CREATE TABLE "api"."push_prefs" (
	"user_id" text PRIMARY KEY NOT NULL,
	"verdict" boolean DEFAULT true NOT NULL,
	"answered" boolean DEFAULT true NOT NULL,
	"expiring" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "api"."pushes" (
	"case_id" text NOT NULL,
	"user_id" text NOT NULL,
	"kind" text NOT NULL,
	"push_id" text,
	CONSTRAINT "pushes_case_id_user_id_kind_pk" PRIMARY KEY("case_id","user_id","kind")
);
--> statement-breakpoint
ALTER TABLE "api"."pushes" ADD CONSTRAINT "pushes_case_id_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "api"."cases"("id") ON DELETE cascade ON UPDATE no action;