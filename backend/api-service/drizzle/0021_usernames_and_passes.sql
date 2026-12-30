CREATE TABLE "api"."court_passes" (
	"user_id" text NOT NULL,
	"ref" text NOT NULL,
	"source" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "court_passes_user_id_ref_pk" PRIMARY KEY("user_id","ref")
);
--> statement-breakpoint
ALTER TABLE "api"."cases" ADD COLUMN "flip_on" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "api"."juror_profiles" ADD COLUMN "listed" boolean DEFAULT true NOT NULL;--> statement-breakpoint
CREATE INDEX "court_passes_active_idx" ON "api"."court_passes" USING btree ("user_id","expires_at");--> statement-breakpoint
-- Usernames are letters, numbers and _ only, and no two alike. Old free-text nicknames are tidied first.
UPDATE "api"."juror_profiles" SET nickname = left(regexp_replace(nickname, '[^A-Za-z0-9_]', '', 'g'), 20);--> statement-breakpoint
UPDATE "api"."juror_profiles" SET nickname = 'Juror' || substr(md5(user_id), 1, 6) WHERE char_length(nickname) < 3;--> statement-breakpoint
UPDATE "api"."juror_profiles" p SET nickname = left(p.nickname, 13) || '_' || substr(md5(p.user_id), 1, 6)
FROM (SELECT user_id, row_number() OVER (PARTITION BY lower(nickname) ORDER BY user_id) AS n FROM "api"."juror_profiles") d
WHERE d.user_id = p.user_id AND d.n > 1;--> statement-breakpoint
CREATE UNIQUE INDEX "juror_profiles_username" ON "api"."juror_profiles" USING btree (lower("nickname"));