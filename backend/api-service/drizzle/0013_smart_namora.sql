CREATE TABLE "api"."ad_reports" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"reason" text NOT NULL,
	"details" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "api"."ad_unlocks" (
	"user_id" text NOT NULL,
	"case_id" text NOT NULL,
	"judge" text NOT NULL,
	"day" integer NOT NULL,
	"sentence" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ad_unlocks_user_id_case_id_judge_pk" PRIMARY KEY("user_id","case_id","judge")
);
--> statement-breakpoint
CREATE TABLE "api"."ai_consents" (
	"user_id" text PRIMARY KEY NOT NULL,
	"provider" text NOT NULL,
	"agreed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "api"."app_settings" (
	"key" text PRIMARY KEY NOT NULL,
	"enabled" boolean NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "api"."remove_ads_purchases" (
	"store" text NOT NULL,
	"transaction_id" text NOT NULL,
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "remove_ads_purchases_store_transaction_id_pk" PRIMARY KEY("store","transaction_id")
);
--> statement-breakpoint
CREATE TABLE "api"."statement_agrees" (
	"case_id" text NOT NULL,
	"author_id" text NOT NULL,
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "statement_agrees_case_id_author_id_user_id_pk" PRIMARY KEY("case_id","author_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "api"."statements" (
	"case_id" text NOT NULL,
	"user_id" text NOT NULL,
	"text" text NOT NULL,
	"hidden" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "statements_case_id_user_id_pk" PRIMARY KEY("case_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "api"."cases" ADD COLUMN "statements_off" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "api"."reports" ADD COLUMN "target" text DEFAULT 'case' NOT NULL;--> statement-breakpoint
ALTER TABLE "api"."reports" ADD COLUMN "reason" text;--> statement-breakpoint
ALTER TABLE "api"."reports" ADD COLUMN "target_user" text;--> statement-breakpoint
ALTER TABLE "api"."votes" ADD COLUMN "first_choice" text;--> statement-breakpoint
ALTER TABLE "api"."votes" ADD COLUMN "scale" text;--> statement-breakpoint
CREATE INDEX "ad_unlocks_day_idx" ON "api"."ad_unlocks" USING btree ("user_id","day");--> statement-breakpoint
CREATE INDEX "remove_ads_user_idx" ON "api"."remove_ads_purchases" USING btree ("user_id");