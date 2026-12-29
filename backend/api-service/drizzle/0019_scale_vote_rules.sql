-- Mountain or molehill: a juror is done voting after their final guilt vote AND their mountain-or-molehill
-- call. "No one is guilty" skips the call. Results stay sealed until then, or until voting is over.
CREATE OR REPLACE FUNCTION "api"."can_see_votes"(p_case text, p_viewer text) RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT api.is_closed(p_case) OR EXISTS (
    SELECT 1 FROM api.votes v WHERE v.case_id = p_case AND v.user_id = p_viewer
      AND (v.choice = 'no_one' OR v.scale IS NOT NULL)
  )
$$;--> statement-breakpoint

-- A ballot is final. It can gain one mountain-or-molehill call, never on a "No one is guilty" vote.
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
    IF OLD.choice = 'no_one' THEN
      RAISE EXCEPTION 'no one is guilty, so there is nothing to call' USING ERRCODE = 'CV005';
    END IF;
    IF api.is_closed(NEW.case_id) THEN
      RAISE EXCEPTION 'voting is not open' USING ERRCODE = 'CV001';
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
  IF NEW.choice = 'no_one' THEN
    NEW.scale := NULL;
  END IF;
  IF NEW.first_choice IS NOT NULL AND (c.both_in_at IS NULL OR c.defense IS NULL) THEN
    NEW.first_choice := NULL;
  END IF;
  NEW.created_at := now();
  RETURN NEW;
END $$;--> statement-breakpoint

-- The stamp, only once voting is over. More mountains than molehills is a mountain; a tie (or no calls) is a molehill.
CREATE FUNCTION "api"."case_stamps"(p_cases jsonb) RETURNS TABLE (case_id text, scale text, mountain int, molehill int) LANGUAGE sql STABLE AS $$
  SELECT ids.id,
    CASE WHEN count(*) FILTER (WHERE v.scale = 'mountain') > count(*) FILTER (WHERE v.scale = 'molehill') THEN 'mountain' ELSE 'molehill' END,
    count(*) FILTER (WHERE v.scale = 'mountain')::int,
    count(*) FILTER (WHERE v.scale = 'molehill')::int
  FROM jsonb_array_elements_text(p_cases) AS ids(id)
  JOIN api.cases c ON c.id = ids.id
  LEFT JOIN api.votes v ON v.case_id = c.id AND v.user_id IS DISTINCT FROM c.author_id AND v.user_id IS DISTINCT FROM c.defendant_id
  WHERE api.is_closed(ids.id)
  GROUP BY ids.id
$$;--> statement-breakpoint

ALTER TABLE "api"."judge_nicknames" ADD CONSTRAINT "judge_nicknames_length" CHECK (char_length("name") BETWEEN 1 AND 20);
