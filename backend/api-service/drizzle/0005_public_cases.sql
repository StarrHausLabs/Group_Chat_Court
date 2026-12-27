ALTER TABLE "api"."cases" ADD COLUMN "is_public" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "api"."cases" ADD COLUMN "hidden" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "api"."cases" ADD COLUMN "closes_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "cases_public_idx" ON "api"."cases" USING btree ("is_public","closes_at");