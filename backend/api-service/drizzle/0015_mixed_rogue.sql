CREATE TABLE "api"."account_status" (
	"user_id" text PRIMARY KEY NOT NULL,
	"paused_until" timestamp with time zone,
	"banned" boolean DEFAULT false NOT NULL,
	"reason" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "api"."mod_appeals" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"item_id" text,
	"text" text NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "api"."mod_items" (
	"id" text PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"source" text NOT NULL,
	"case_id" text,
	"author_id" text,
	"excerpt" text NOT NULL,
	"outcome" text NOT NULL,
	"category" text NOT NULL,
	"reason" text NOT NULL,
	"priority" text NOT NULL,
	"reporters" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "api"."mod_log" (
	"id" text PRIMARY KEY NOT NULL,
	"item_id" text,
	"actor" text NOT NULL,
	"action" text NOT NULL,
	"user_id" text,
	"case_id" text,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "api"."strikes" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"category" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "api"."cases" ADD COLUMN "paused" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "api"."juror_profiles" ADD COLUMN "held" boolean DEFAULT false NOT NULL;--> statement-breakpoint
CREATE INDEX "mod_items_status_idx" ON "api"."mod_items" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "mod_items_author_idx" ON "api"."mod_items" USING btree ("author_id");--> statement-breakpoint
CREATE INDEX "mod_log_created_idx" ON "api"."mod_log" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "strikes_user_idx" ON "api"."strikes" USING btree ("user_id","created_at");