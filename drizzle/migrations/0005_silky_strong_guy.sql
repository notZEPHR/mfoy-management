DROP INDEX "staff_org_userId_uidx";--> statement-breakpoint
DROP INDEX "staff_org_email_uidx";--> statement-breakpoint
CREATE UNIQUE INDEX "staff_org_userId_uidx" ON "staff" USING btree ("organization_id","user_id") WHERE "staff"."deleted_at" IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "staff_org_email_uidx" ON "staff" USING btree ("organization_id","email") WHERE "staff"."deleted_at" IS NULL;