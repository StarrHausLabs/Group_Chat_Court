CREATE TABLE "api"."blocks" (
	"user_id" text NOT NULL,
	"blocked_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "blocks_user_id_blocked_id_pk" PRIMARY KEY("user_id","blocked_id")
);
--> statement-breakpoint
CREATE TABLE "api"."case_shares" (
	"case_id" text NOT NULL,
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "case_shares_case_id_user_id_pk" PRIMARY KEY("case_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "api"."judge_purchases" (
	"store" text NOT NULL,
	"transaction_id" text NOT NULL,
	"user_id" text NOT NULL,
	"judge" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "judge_purchases_store_transaction_id_pk" PRIMARY KEY("store","transaction_id")
);
--> statement-breakpoint
CREATE TABLE "api"."juror_profiles" (
	"user_id" text PRIMARY KEY NOT NULL,
	"nickname" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "api"."juror_results" (
	"case_id" text NOT NULL,
	"user_id" text NOT NULL,
	"matched" boolean NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "juror_results_case_id_user_id_pk" PRIMARY KEY("case_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "api"."removal_requests" (
	"id" text PRIMARY KEY NOT NULL,
	"case_id" text NOT NULL,
	"user_id" text,
	"reason" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "api"."sealed_stories" (
	"case_id" text PRIMARY KEY NOT NULL,
	"story" text NOT NULL,
	"evidence" text
);
--> statement-breakpoint
CREATE TABLE "api"."sentence_reviews" (
	"case_id" text NOT NULL,
	"user_id" text NOT NULL,
	"choice" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sentence_reviews_case_id_user_id_pk" PRIMARY KEY("case_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "api"."summonses" (
	"case_id" text PRIMARY KEY NOT NULL,
	"token" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"notify_email" text,
	"side_key_hash" text,
	CONSTRAINT "summonses_token_unique" UNIQUE("token"),
	CONSTRAINT "summonses_side_key_hash_unique" UNIQUE("side_key_hash")
);
--> statement-breakpoint
DROP INDEX "api"."case_members_uq";--> statement-breakpoint
DROP INDEX "api"."votes_case_user_uq";--> statement-breakpoint
ALTER TABLE "api"."case_members" ADD CONSTRAINT "case_members_case_id_user_id_pk" PRIMARY KEY("case_id","user_id");--> statement-breakpoint
ALTER TABLE "api"."votes" ADD CONSTRAINT "votes_case_id_user_id_pk" PRIMARY KEY("case_id","user_id");--> statement-breakpoint
ALTER TABLE "api"."cases" ADD COLUMN "mode" text DEFAULT 'legacy' NOT NULL;--> statement-breakpoint
ALTER TABLE "api"."cases" ADD COLUMN "judge" text DEFAULT 'main' NOT NULL;--> statement-breakpoint
ALTER TABLE "api"."cases" ADD COLUMN "opened_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "api"."cases" ADD COLUMN "voting_hours" integer;--> statement-breakpoint
ALTER TABLE "api"."cases" ADD COLUMN "both_in_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "api"."cases" ADD COLUMN "private_lock" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "api"."cases" ADD COLUMN "ruling" text;--> statement-breakpoint
ALTER TABLE "api"."cases" ADD COLUMN "sentenced_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "api"."cases" ADD COLUMN "rebuttal_a" text;--> statement-breakpoint
ALTER TABLE "api"."cases" ADD COLUMN "rebuttal_b" text;--> statement-breakpoint
ALTER TABLE "api"."cases" ADD COLUMN "author_notice" text;--> statement-breakpoint
CREATE INDEX "judge_purchases_user_idx" ON "api"."judge_purchases" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "juror_results_user_idx" ON "api"."juror_results" USING btree ("user_id");