DROP INDEX "notificationSetting_org_key_uidx";--> statement-breakpoint
DROP INDEX "notificationSetting_organizationId_idx";--> statement-breakpoint
ALTER TABLE "notification_setting" ADD COLUMN "user_id" text NOT NULL;--> statement-breakpoint
ALTER TABLE "notification_setting" ADD CONSTRAINT "notification_setting_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "notificationSetting_user_org_key_uidx" ON "notification_setting" USING btree ("organization_id","user_id","key");--> statement-breakpoint
CREATE INDEX "notificationSetting_organizationId_user_idx" ON "notification_setting" USING btree ("organization_id","user_id");