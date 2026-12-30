CREATE TABLE "api"."account_devices" (
	"user_id" text NOT NULL,
	"device" text NOT NULL,
	"first_seen" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "account_devices_user_id_device_pk" PRIMARY KEY("user_id","device")
);
--> statement-breakpoint
CREATE TABLE "api"."story_flags" (
	"case_id" text NOT NULL,
	"user_id" text NOT NULL,
	"device" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "story_flags_case_id_user_id_pk" PRIMARY KEY("case_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "api"."cases" ADD COLUMN "flagged_fiction" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "api"."cases" ADD COLUMN "flags_cleared" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "api"."votes" ADD COLUMN "device" text;--> statement-breakpoint
ALTER TABLE "api"."story_flags" ADD CONSTRAINT "story_flags_case_id_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "api"."cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "account_devices_device_idx" ON "api"."account_devices" USING btree ("device");--> statement-breakpoint
CREATE INDEX "story_flags_user_idx" ON "api"."story_flags" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "votes_one_per_device" ON "api"."votes" USING btree ("case_id","device");