ALTER TABLE "profiles" ADD COLUMN "exam_date" date;--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_exam_date" CHECK ("profiles"."exam_date" in ('2027-02-06', '2027-02-13'));