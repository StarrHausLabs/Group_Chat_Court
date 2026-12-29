CREATE TABLE "api"."judge_nicknames" (
	"user_id" text NOT NULL,
	"judge" text NOT NULL,
	"name" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "judge_nicknames_user_id_judge_pk" PRIMARY KEY("user_id","judge")
);
--> statement-breakpoint
CREATE TABLE "api"."juror_avatars" (
	"user_id" text PRIMARY KEY NOT NULL,
	"parts" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
