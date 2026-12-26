DROP INDEX "api"."case_members_pk";--> statement-breakpoint
DROP INDEX "api"."votes_case_user_idx";--> statement-breakpoint
CREATE UNIQUE INDEX "case_members_uq" ON "api"."case_members" USING btree ("case_id","user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "votes_case_user_uq" ON "api"."votes" USING btree ("case_id","user_id");