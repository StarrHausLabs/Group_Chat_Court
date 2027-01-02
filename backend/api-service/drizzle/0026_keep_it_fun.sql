ALTER TABLE "api"."case_details" ADD COLUMN "kind" text DEFAULT 'detail' NOT NULL;--> statement-breakpoint
ALTER TABLE "api"."push_prefs" ADD COLUMN "aftermath" boolean DEFAULT true NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "case_details_one_aftermath" ON "api"."case_details" USING btree ("case_id","side") WHERE kind = 'aftermath';