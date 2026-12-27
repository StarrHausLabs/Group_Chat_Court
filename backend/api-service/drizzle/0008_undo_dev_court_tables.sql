-- The GitHub main branch rebuilt public cases, deadlines and blocking with its own tables.
-- Remove the earlier versions so its migrations apply cleanly on top.
DROP TABLE IF EXISTS "api"."featured_days";--> statement-breakpoint
DROP TABLE IF EXISTS "api"."blocks";--> statement-breakpoint
DROP INDEX IF EXISTS "api"."cases_public_idx";--> statement-breakpoint
ALTER TABLE "api"."cases" DROP COLUMN IF EXISTS "is_public";--> statement-breakpoint
ALTER TABLE "api"."cases" DROP COLUMN IF EXISTS "closes_at";
