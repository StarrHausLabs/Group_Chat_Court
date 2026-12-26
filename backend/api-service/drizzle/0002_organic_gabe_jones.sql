CREATE TABLE "api"."case_members" (
	"case_id" text NOT NULL,
	"user_id" text NOT NULL,
	"role" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "api"."cases" (
	"id" text PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"author_id" text,
	"author_name" text NOT NULL,
	"anonymous" integer DEFAULT 0 NOT NULL,
	"title" text NOT NULL,
	"category" text NOT NULL,
	"story" text NOT NULL,
	"defendant_name" text NOT NULL,
	"defendant_id" text,
	"defense" text,
	"evidence" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"verdict" jsonb,
	"appeals" integer DEFAULT 0 NOT NULL,
	"daily_day" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "cases_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "api"."reports" (
	"id" text PRIMARY KEY NOT NULL,
	"case_id" text NOT NULL,
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "api"."votes" (
	"case_id" text NOT NULL,
	"user_id" text NOT NULL,
	"choice" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "case_members_pk" ON "api"."case_members" USING btree ("case_id","user_id");--> statement-breakpoint
CREATE INDEX "case_members_user_idx" ON "api"."case_members" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "cases_daily_idx" ON "api"."cases" USING btree ("daily_day");--> statement-breakpoint
CREATE INDEX "votes_case_user_idx" ON "api"."votes" USING btree ("case_id","user_id");--> statement-breakpoint
CREATE INDEX "votes_user_idx" ON "api"."votes" USING btree ("user_id");