CREATE TYPE "public"."genders" AS ENUM('male', 'female');--> statement-breakpoint
ALTER TABLE "staff" ADD COLUMN "gender" "genders" NOT NULL;--> statement-breakpoint
CREATE INDEX "staff_org_gender_idx" ON "staff" USING btree ("organization_id","gender");