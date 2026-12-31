CREATE TABLE "api"."case_details" (
	"id" text PRIMARY KEY NOT NULL,
	"case_id" text NOT NULL,
	"user_id" text NOT NULL,
	"side" text NOT NULL,
	"text" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "api"."info_requests" (
	"case_id" text NOT NULL,
	"user_id" text NOT NULL,
	"need" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "info_requests_case_id_user_id_pk" PRIMARY KEY("case_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "api"."case_details" ADD CONSTRAINT "case_details_case_id_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "api"."cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "api"."info_requests" ADD CONSTRAINT "info_requests_case_id_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "api"."cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "case_details_case_idx" ON "api"."case_details" USING btree ("case_id");--> statement-breakpoint
CREATE INDEX "case_details_user_idx" ON "api"."case_details" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "info_requests_user_idx" ON "api"."info_requests" USING btree ("user_id");