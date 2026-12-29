-- The Flip: a vote is still final, but it records the first pick the juror made before reading the
-- other side, and later one Mountain-or-Molehill answer. Nothing else about a ballot can change.
CREATE OR REPLACE FUNCTION "api"."guard_vote"() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE c api.cases;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.case_id IS DISTINCT FROM OLD.case_id OR NEW.user_id IS DISTINCT FROM OLD.user_id
      OR NEW.choice IS DISTINCT FROM OLD.choice OR NEW.first_choice IS DISTINCT FROM OLD.first_choice
      OR NEW.created_at IS DISTINCT FROM OLD.created_at OR OLD.scale IS NOT NULL
      OR NEW.scale IS NULL OR NEW.scale NOT IN ('mountain', 'molehill') THEN
      RAISE EXCEPTION 'votes are final' USING ERRCODE = 'CV003';
    END IF;
    RETURN NEW;
  END IF;
  SELECT * INTO c FROM api.cases WHERE id = NEW.case_id FOR SHARE;
  IF c.id IS NULL OR c.opened_at IS NULL OR api.is_closed(NEW.case_id) THEN
    RAISE EXCEPTION 'voting is not open' USING ERRCODE = 'CV001';
  END IF;
  IF NEW.user_id = c.author_id OR NEW.user_id = c.defendant_id THEN
    RAISE EXCEPTION 'a side cannot vote' USING ERRCODE = 'CV002';
  END IF;
  IF NEW.choice NOT IN ('side_a', 'side_b', 'both', 'no_one')
    OR (NEW.first_choice IS NOT NULL AND NEW.first_choice NOT IN ('side_a', 'side_b', 'both', 'no_one'))
    OR (NEW.scale IS NOT NULL AND NEW.scale NOT IN ('mountain', 'molehill')) THEN
    RAISE EXCEPTION 'unknown choice' USING ERRCODE = 'CV004';
  END IF;
  -- A first pick only exists where there were two stories to flip between.
  IF NEW.first_choice IS NOT NULL AND (c.both_in_at IS NULL OR c.defense IS NULL) THEN
    NEW.first_choice := NULL;
  END IF;
  NEW.created_at := now();
  RETURN NEW;
END $$;--> statement-breakpoint

-- Flip counts for any cases. Only ballots with a first pick took part in The Flip.
CREATE FUNCTION "api"."flip_counts"(p_cases jsonb) RETURNS TABLE (case_id text, flips int, flipped int, mountain int, molehill int) LANGUAGE sql STABLE AS $$
  SELECT v.case_id,
    count(*) FILTER (WHERE v.first_choice IS NOT NULL)::int,
    count(*) FILTER (WHERE v.first_choice IS NOT NULL AND v.first_choice <> v.choice)::int,
    count(*) FILTER (WHERE v.scale = 'mountain')::int,
    count(*) FILTER (WHERE v.scale = 'molehill')::int
  FROM api.votes v JOIN api.cases c ON c.id = v.case_id
  WHERE v.case_id IN (SELECT id FROM jsonb_array_elements_text(p_cases) AS ids(id))
    AND v.user_id IS DISTINCT FROM c.author_id AND v.user_id IS DISTINCT FROM c.defendant_id
  GROUP BY v.case_id
$$;--> statement-breakpoint

-- Juror Statements are on for a case unless a side turned them off. Public cases (and the Case of
-- the Day) also need the owner's public_statements switch, which starts off.
CREATE FUNCTION "api"."statements_open"(p_case text) RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM api.cases c WHERE c.id = p_case AND NOT c.statements_off AND (
      (NOT c.is_public AND c.daily_day IS NULL)
      OR COALESCE((SELECT s.enabled FROM api.app_settings s WHERE s.key = 'public_statements'), false)
    )
  )
$$;--> statement-breakpoint

CREATE FUNCTION "api"."guard_statement"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.case_id IS DISTINCT FROM OLD.case_id OR NEW.user_id IS DISTINCT FROM OLD.user_id
      OR NEW.text IS DISTINCT FROM OLD.text OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION 'statements are final' USING ERRCODE = 'CV003';
    END IF;
    RETURN NEW;
  END IF;
  IF NOT api.statements_open(NEW.case_id) THEN
    RAISE EXCEPTION 'statements are off for this case' USING ERRCODE = 'CV001';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM api.counted_votes v WHERE v.case_id = NEW.case_id AND v.user_id = NEW.user_id) THEN
    RAISE EXCEPTION 'only jurors who voted can make a statement' USING ERRCODE = 'CV002';
  END IF;
  IF char_length(btrim(NEW.text)) < 1 OR char_length(NEW.text) > 120 THEN
    RAISE EXCEPTION 'a statement is 1 to 120 characters' USING ERRCODE = 'CV004';
  END IF;
  NEW.hidden := false;
  NEW.created_at := now();
  RETURN NEW;
END $$;--> statement-breakpoint
CREATE TRIGGER "guard_statement" BEFORE INSERT OR UPDATE ON "api"."statements" FOR EACH ROW EXECUTE FUNCTION "api"."guard_statement"();--> statement-breakpoint

-- What a viewer may read: nothing until they have cast their final vote or the case has closed.
-- Hidden statements, statements by someone either of them blocked, and ones the viewer reported are
-- left out, except the viewer's own. Authors are never named: `key` is stable within one case only.
CREATE FUNCTION "api"."visible_statements"(p_case text, p_viewer text)
RETURNS TABLE (key text, body text, choice text, flipped boolean, agrees int, agreed boolean, mine boolean, hidden boolean, created_at timestamptz)
LANGUAGE sql STABLE AS $$
  SELECT md5(s.case_id || ':' || s.user_id), s.text, v.choice,
    (v.first_choice IS NOT NULL AND v.first_choice <> v.choice),
    (SELECT count(*)::int FROM api.statement_agrees a WHERE a.case_id = s.case_id AND a.author_id = s.user_id),
    EXISTS (SELECT 1 FROM api.statement_agrees a WHERE a.case_id = s.case_id AND a.author_id = s.user_id AND a.user_id = p_viewer),
    s.user_id = p_viewer, s.hidden, s.created_at
  FROM api.statements s
  LEFT JOIN api.votes v ON v.case_id = s.case_id AND v.user_id = s.user_id
  WHERE s.case_id = p_case
    AND p_viewer IS NOT NULL
    AND api.can_see_votes(p_case, p_viewer)
    AND api.statements_open(p_case)
    AND (s.user_id = p_viewer OR (
      NOT s.hidden
      AND NOT EXISTS (SELECT 1 FROM api.blocks b WHERE (b.user_id = p_viewer AND b.blocked_id = s.user_id) OR (b.user_id = s.user_id AND b.blocked_id = p_viewer))
      AND NOT EXISTS (SELECT 1 FROM api.reports r WHERE r.case_id = s.case_id AND r.target = 'statement' AND r.target_user = s.user_id AND r.user_id = p_viewer)
    ))
$$;--> statement-breakpoint

CREATE FUNCTION "api"."guard_agree"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN RAISE EXCEPTION 'agreeing is once' USING ERRCODE = 'CV003'; END IF;
  IF NEW.user_id = NEW.author_id THEN RAISE EXCEPTION 'not your own statement' USING ERRCODE = 'CV002'; END IF;
  IF NOT EXISTS (SELECT 1 FROM api.visible_statements(NEW.case_id, NEW.user_id) v WHERE v.key = md5(NEW.case_id || ':' || NEW.author_id) AND NOT v.hidden) THEN
    RAISE EXCEPTION 'that statement is not visible' USING ERRCODE = 'CV002';
  END IF;
  NEW.created_at := now();
  RETURN NEW;
END $$;--> statement-breakpoint
CREATE TRIGGER "guard_agree" BEFORE INSERT OR UPDATE ON "api"."statement_agrees" FOR EACH ROW EXECUTE FUNCTION "api"."guard_agree"();--> statement-breakpoint

CREATE OR REPLACE FUNCTION "api"."purge_case"(p_case text) RETURNS void LANGUAGE sql AS $$
  DELETE FROM api.statement_agrees WHERE case_id = p_case;
  DELETE FROM api.statements WHERE case_id = p_case;
  DELETE FROM api.ad_unlocks WHERE case_id = p_case;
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
