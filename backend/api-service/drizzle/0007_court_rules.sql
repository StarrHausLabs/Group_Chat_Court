-- Existing cases keep working: they are open, and old ballots and rulings take the new names.
UPDATE "api"."cases" SET "opened_at" = "created_at";--> statement-breakpoint
UPDATE "api"."votes" SET "choice" = CASE "choice" WHEN 'guilty' THEN 'side_a' WHEN 'not_guilty' THEN 'side_b' ELSE "choice" END;--> statement-breakpoint
UPDATE "api"."cases" SET "ruling" = CASE "verdict"->>'ruling' WHEN 'guilty' THEN 'side_a' WHEN 'not_guilty' THEN 'side_b' WHEN 'both' THEN 'both' ELSE 'no_one' END WHERE "verdict" IS NOT NULL;--> statement-breakpoint
UPDATE "api"."cases" SET "author_name" = 'The plaintiff' WHERE "anonymous" = 1 AND "daily_day" IS NULL;--> statement-breakpoint
UPDATE "api"."cases" AS c SET "author_name" = n.a, "defendant_name" = n.b FROM (VALUES
  ('daily-00', 'Fry Guardian', 'Hungry After All'),
  ('daily-01', 'Lock Box', 'Team 78 Degrees'),
  ('daily-02', 'Exact Change', 'Free Rider'),
  ('daily-03', 'Label Maker', 'Midnight Snacker'),
  ('daily-04', 'Unread', 'Seen at 9:02'),
  ('daily-05', 'Episode Ahead', 'Couch Sleeper'),
  ('daily-06', 'Out by Five', 'Quick Sync'),
  ('daily-07', 'Regifter', 'Candle Owner'),
  ('daily-08', 'Still Soaking', 'Lasagna Pan'),
  ('daily-09', 'Shotgun', 'Best Friend')
) AS n(id, a, b) WHERE c."id" = n.id;--> statement-breakpoint
ALTER TABLE "api"."cases" ADD CONSTRAINT "cases_rebuttal_length" CHECK (char_length("rebuttal_a") <= 200 AND char_length("rebuttal_b") <= 200);--> statement-breakpoint

-- Voting is over: the deadline passed, or the case was ruled on under the old rules.
CREATE FUNCTION "api"."is_closed"(p_case text) RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM api.cases c WHERE c.id = p_case AND c.opened_at IS NOT NULL
      AND (c.closes_at <= now() OR c.ruling IS NOT NULL OR (c.daily_day IS NOT NULL AND c.closes_at IS NULL))
  )
$$;--> statement-breakpoint

-- Counts stay hidden until this viewer has voted or voting is over. Everything that shows votes reads them here.
CREATE FUNCTION "api"."can_see_votes"(p_case text, p_viewer text) RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT api.is_closed(p_case) OR EXISTS (SELECT 1 FROM api.votes v WHERE v.case_id = p_case AND v.user_id = p_viewer)
$$;--> statement-breakpoint

-- Ballots that count: a known choice, not cast by someone who is one of the two sides.
CREATE VIEW "api"."counted_votes" AS
  SELECT v.case_id, v.user_id, v.choice FROM api.votes v JOIN api.cases c ON c.id = v.case_id
  WHERE v.choice IN ('side_a', 'side_b', 'both', 'no_one')
    AND v.user_id IS DISTINCT FROM c.author_id AND v.user_id IS DISTINCT FROM c.defendant_id;--> statement-breakpoint

CREATE FUNCTION "api"."case_tallies"(p_cases jsonb, p_viewer text) RETURNS TABLE (case_id text, choice text, n int) LANGUAGE sql STABLE AS $$
  SELECT v.case_id, v.choice, count(*)::int FROM api.counted_votes v
  WHERE v.case_id IN (SELECT id FROM jsonb_array_elements_text(p_cases) AS ids(id) WHERE api.can_see_votes(id, p_viewer))
  GROUP BY v.case_id, v.choice
$$;--> statement-breakpoint

-- The jury's decision. Fewer than 3 votes, or a tie for first, is a hung jury.
CREATE FUNCTION "api"."case_outcome"(p_case text) RETURNS text LANGUAGE sql STABLE AS $$
  WITH t AS (SELECT choice, count(*) AS n FROM api.counted_votes WHERE case_id = p_case GROUP BY choice),
  top AS (SELECT choice FROM t WHERE n = (SELECT max(n) FROM t))
  SELECT CASE
    WHEN NOT api.is_closed(p_case) THEN NULL
    WHEN COALESCE((SELECT sum(n) FROM t), 0) < 3 OR (SELECT count(*) FROM top) <> 1 THEN 'hung'
    ELSE (SELECT choice FROM top)
  END
$$;--> statement-breakpoint

CREATE FUNCTION "api"."settle_cases"() RETURNS void LANGUAGE sql AS $$
  UPDATE api.cases SET ruling = api.case_outcome(id)
  WHERE ruling IS NULL AND opened_at IS NOT NULL AND closes_at <= now()
$$;--> statement-breakpoint

CREATE FUNCTION "api"."review_tally"(p_case text, p_viewer text) RETURNS TABLE (choice text, n int) LANGUAGE sql STABLE AS $$
  SELECT r.choice, count(*)::int FROM api.sentence_reviews r JOIN api.cases c ON c.id = r.case_id
  WHERE r.case_id = p_case AND (
    c.verdict->>'final' = 'true' OR c.sentenced_at + interval '24 hours' <= now()
    OR EXISTS (SELECT 1 FROM api.sentence_reviews m WHERE m.case_id = p_case AND m.user_id = p_viewer)
  )
  GROUP BY r.choice
$$;--> statement-breakpoint

-- Null while jurors can still rate the sentence. A tie, or no ratings, leaves the sentence as it is.
CREATE FUNCTION "api"."review_outcome"(p_case text) RETURNS text LANGUAGE sql STABLE AS $$
  WITH t AS (SELECT choice, count(*) AS n FROM api.sentence_reviews WHERE case_id = p_case GROUP BY choice),
  top AS (SELECT choice FROM t WHERE n = (SELECT max(n) FROM t))
  SELECT CASE WHEN (SELECT count(*) FROM top) = 1 THEN (SELECT choice FROM top) ELSE 'fair' END
  FROM api.cases c WHERE c.id = p_case AND c.sentenced_at + interval '24 hours' <= now()
$$;--> statement-breakpoint

CREATE FUNCTION "api"."guard_vote"() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE c api.cases;
BEGIN
  IF TG_OP = 'UPDATE' THEN RAISE EXCEPTION 'votes are final' USING ERRCODE = 'CV003'; END IF;
  SELECT * INTO c FROM api.cases WHERE id = NEW.case_id FOR SHARE;
  IF c.id IS NULL OR c.opened_at IS NULL OR api.is_closed(NEW.case_id) THEN
    RAISE EXCEPTION 'voting is not open' USING ERRCODE = 'CV001';
  END IF;
  IF NEW.user_id = c.author_id OR NEW.user_id = c.defendant_id THEN
    RAISE EXCEPTION 'a side cannot vote' USING ERRCODE = 'CV002';
  END IF;
  IF NEW.choice NOT IN ('side_a', 'side_b', 'both', 'no_one') THEN
    RAISE EXCEPTION 'unknown choice' USING ERRCODE = 'CV004';
  END IF;
  NEW.created_at := now();
  RETURN NEW;
END $$;--> statement-breakpoint
CREATE TRIGGER "guard_vote" BEFORE INSERT OR UPDATE ON "api"."votes" FOR EACH ROW EXECUTE FUNCTION "api"."guard_vote"();--> statement-breakpoint

CREATE FUNCTION "api"."guard_review"() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE c api.cases;
BEGIN
  IF TG_OP = 'UPDATE' THEN RAISE EXCEPTION 'ratings are final' USING ERRCODE = 'CV003'; END IF;
  SELECT * INTO c FROM api.cases WHERE id = NEW.case_id FOR SHARE;
  IF c.sentenced_at IS NULL OR c.verdict->>'final' = 'true' OR c.sentenced_at + interval '24 hours' <= now() THEN
    RAISE EXCEPTION 'the rating window is closed' USING ERRCODE = 'CV001';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM api.counted_votes v WHERE v.case_id = NEW.case_id AND v.user_id = NEW.user_id) THEN
    RAISE EXCEPTION 'only jurors who voted can rate' USING ERRCODE = 'CV002';
  END IF;
  IF NEW.choice NOT IN ('too_soft', 'fair', 'too_harsh') THEN
    RAISE EXCEPTION 'unknown choice' USING ERRCODE = 'CV004';
  END IF;
  RETURN NEW;
END $$;--> statement-breakpoint
CREATE TRIGGER "guard_review" BEFORE INSERT OR UPDATE ON "api"."sentence_reviews" FOR EACH ROW EXECUTE FUNCTION "api"."guard_review"();--> statement-breakpoint

CREATE FUNCTION "api"."guard_case"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.ruling IS DISTINCT FROM OLD.ruling
    AND (OLD.ruling IS NOT NULL OR NEW.ruling IS DISTINCT FROM api.case_outcome(OLD.id)) THEN
    RAISE EXCEPTION 'only the jury decides' USING ERRCODE = 'CV005';
  END IF;
  IF NEW.verdict IS DISTINCT FROM OLD.verdict THEN
    IF OLD.verdict IS NULL THEN
      IF OLD.ruling IS NULL THEN RAISE EXCEPTION 'no ruling yet' USING ERRCODE = 'CV005'; END IF;
    ELSIF OLD.verdict->>'final' = 'true' OR NEW.verdict->>'final' IS DISTINCT FROM 'true'
      OR COALESCE(api.review_outcome(OLD.id), 'fair') = 'fair' THEN
      RAISE EXCEPTION 'the sentence stands' USING ERRCODE = 'CV005';
    END IF;
  END IF;
  IF OLD.closes_at IS NOT NULL AND NEW.closes_at IS DISTINCT FROM OLD.closes_at THEN
    RAISE EXCEPTION 'the deadline is fixed' USING ERRCODE = 'CV001';
  END IF;
  IF OLD.opened_at IS NOT NULL AND NEW.opened_at IS DISTINCT FROM OLD.opened_at THEN
    RAISE EXCEPTION 'already open' USING ERRCODE = 'CV001';
  END IF;
  IF (OLD.private_lock AND NOT NEW.private_lock) OR (NEW.private_lock AND NEW.is_public) THEN
    RAISE EXCEPTION 'this case stays private' USING ERRCODE = 'CV006';
  END IF;
  -- Both sides are in only when a second story arrives before voting opens.
  IF NEW.both_in_at IS DISTINCT FROM OLD.both_in_at AND (OLD.opened_at IS NOT NULL OR NEW.defense IS NULL OR NEW.story = '') THEN
    RAISE EXCEPTION 'both stories are required' USING ERRCODE = 'CV007';
  END IF;
  -- Open stories are locked. A side deleting their account may still erase their own.
  IF OLD.opened_at IS NOT NULL AND (NEW.story IS DISTINCT FROM OLD.story
    OR (OLD.mode <> 'legacy' AND NEW.evidence IS DISTINCT FROM OLD.evidence AND (OLD.defense IS NULL OR NEW.defense IS NOT NULL))
    OR (NEW.defense IS DISTINCT FROM OLD.defense AND NEW.defense IS NOT NULL AND OLD.mode <> 'legacy')) THEN
    RAISE EXCEPTION 'the stories are locked' USING ERRCODE = 'CV007';
  END IF;
  IF (NEW.rebuttal_a IS NOT NULL AND NEW.rebuttal_a IS DISTINCT FROM OLD.rebuttal_a AND OLD.rebuttal_a IS NOT NULL)
    OR (NEW.rebuttal_b IS NOT NULL AND NEW.rebuttal_b IS DISTINCT FROM OLD.rebuttal_b AND OLD.rebuttal_b IS NOT NULL) THEN
    RAISE EXCEPTION 'one rebuttal each' USING ERRCODE = 'CV003';
  END IF;
  IF ((NEW.rebuttal_a IS NOT NULL AND OLD.rebuttal_a IS NULL) OR (NEW.rebuttal_b IS NOT NULL AND OLD.rebuttal_b IS NULL))
    AND (OLD.both_in_at IS NULL OR OLD.opened_at + interval '12 hours' <= now() OR api.is_closed(OLD.id)) THEN
    RAISE EXCEPTION 'rebuttals are closed' USING ERRCODE = 'CV001';
  END IF;
  IF NEW.defendant_id IS NOT NULL AND NEW.defendant_id IS DISTINCT FROM OLD.defendant_id
    AND EXISTS (SELECT 1 FROM api.votes v WHERE v.case_id = OLD.id AND v.user_id = NEW.defendant_id) THEN
    RAISE EXCEPTION 'a juror cannot become a side' USING ERRCODE = 'CV002';
  END IF;
  RETURN NEW;
END $$;--> statement-breakpoint
CREATE TRIGGER "guard_case" BEFORE UPDATE ON "api"."cases" FOR EACH ROW EXECUTE FUNCTION "api"."guard_case"();--> statement-breakpoint

CREATE FUNCTION "api"."record_jurors"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.ruling <> 'hung' THEN
    INSERT INTO api.juror_results (case_id, user_id, matched)
    SELECT case_id, user_id, choice = NEW.ruling FROM api.counted_votes WHERE case_id = NEW.id
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NULL;
END $$;--> statement-breakpoint
CREATE TRIGGER "record_jurors" AFTER UPDATE OF "ruling" ON "api"."cases" FOR EACH ROW
  WHEN (OLD.ruling IS NULL AND NEW.ruling IS NOT NULL) EXECUTE FUNCTION "api"."record_jurors"();--> statement-breakpoint

-- Unseals the filer's story, and the other side's with it when there is one, and starts the clock.
CREATE FUNCTION "api"."open_case"(p_case text, p_name text, p_story text, p_evidence text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  UPDATE api.cases c SET
    story = s.story,
    defense = p_story,
    defendant_name = COALESCE(p_name, c.defendant_name),
    evidence = (CASE WHEN s.evidence IS NULL THEN '[]'::jsonb ELSE jsonb_build_array(jsonb_build_object('by', c.author_name, 'text', s.evidence, 'at', now())) END)
      || (CASE WHEN p_evidence IS NULL THEN '[]'::jsonb ELSE jsonb_build_array(jsonb_build_object('by', p_name, 'text', p_evidence, 'at', now() + interval '1 millisecond')) END),
    both_in_at = CASE WHEN p_story IS NULL THEN NULL ELSE now() END,
    author_notice = CASE WHEN p_story IS NULL THEN NULL ELSE 'answered' END,
    opened_at = now(),
    closes_at = now() + make_interval(hours => c.voting_hours)
  FROM api.sealed_stories s WHERE c.id = p_case AND s.case_id = c.id AND c.opened_at IS NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'already open' USING ERRCODE = 'CV001'; END IF;
  DELETE FROM api.sealed_stories WHERE case_id = p_case;
END $$;--> statement-breakpoint

CREATE FUNCTION "api"."pending_summons"(p_token text) RETURNS text LANGUAGE plpgsql AS $$
DECLARE s api.summonses;
BEGIN
  SELECT * INTO s FROM api.summonses WHERE token = p_token FOR UPDATE;
  IF s.case_id IS NULL OR s.status <> 'pending' THEN RAISE EXCEPTION 'summons already used' USING ERRCODE = 'CV003'; END IF;
  IF s.expires_at <= now() THEN RAISE EXCEPTION 'summons ran out' USING ERRCODE = 'CV001'; END IF;
  RETURN s.case_id;
END $$;--> statement-breakpoint

CREATE FUNCTION "api"."answer_summons"(p_token text, p_name text, p_story text, p_evidence text, p_key_hash text) RETURNS text LANGUAGE plpgsql AS $$
DECLARE v_case text := api.pending_summons(p_token);
BEGIN
  UPDATE api.summonses SET status = 'answered', side_key_hash = p_key_hash WHERE case_id = v_case;
  PERFORM api.open_case(v_case, p_name, p_story, p_evidence);
  RETURN v_case;
END $$;--> statement-breakpoint

CREATE FUNCTION "api"."decline_summons"(p_token text) RETURNS text LANGUAGE plpgsql AS $$
DECLARE v_case text := api.pending_summons(p_token);
BEGIN
  UPDATE api.summonses SET status = 'declined' WHERE case_id = v_case;
  UPDATE api.cases SET author_notice = 'declined' WHERE id = v_case;
  RETURN v_case;
END $$;--> statement-breakpoint

CREATE FUNCTION "api"."keep_private"(p_token text) RETURNS text LANGUAGE plpgsql AS $$
DECLARE v_case text := api.pending_summons(p_token);
BEGIN
  UPDATE api.cases SET is_public = false, private_lock = true, author_notice = 'private' WHERE id = v_case;
  RETURN v_case;
END $$;--> statement-breakpoint

-- Going on with one side is only possible once the other declined or ran out of time.
CREATE FUNCTION "api"."continue_one_sided"(p_case text, p_author text) RETURNS void LANGUAGE plpgsql AS $$
DECLARE s api.summonses;
BEGIN
  SELECT q.* INTO s FROM api.summonses q JOIN api.cases c ON c.id = q.case_id
    WHERE q.case_id = p_case AND c.author_id = p_author FOR UPDATE OF q;
  IF s.case_id IS NULL THEN RAISE EXCEPTION 'not your case' USING ERRCODE = 'CV002'; END IF;
  IF s.status = 'pending' AND s.expires_at > now() THEN RAISE EXCEPTION 'still waiting' USING ERRCODE = 'CV001'; END IF;
  PERFORM api.open_case(p_case, NULL, NULL, NULL);
END $$;--> statement-breakpoint

-- Removes everything about a case. Jurors keep the match they already earned.
CREATE FUNCTION "api"."purge_case"(p_case text) RETURNS void LANGUAGE sql AS $$
  DELETE FROM api.votes WHERE case_id = p_case;
  DELETE FROM api.sentence_reviews WHERE case_id = p_case;
  DELETE FROM api.case_members WHERE case_id = p_case;
  DELETE FROM api.case_shares WHERE case_id = p_case;
  DELETE FROM api.reports WHERE case_id = p_case;
  DELETE FROM api.removal_requests WHERE case_id = p_case;
  DELETE FROM api.sealed_stories WHERE case_id = p_case;
  DELETE FROM api.summonses WHERE case_id = p_case;
  DELETE FROM api.cases WHERE id = p_case;
$$;
