CREATE TABLE "sms_delivery" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cron_run_id" uuid,
	"organization_id" text NOT NULL,
	"request_id" text NOT NULL,
	"dest_addr" text NOT NULL,
	"submit_code" integer,
	"status" text,
	"submitted_at" timestamp DEFAULT now() NOT NULL,
	"last_checked_at" timestamp,
	"check_count" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "sms_delivery" ADD CONSTRAINT "sms_delivery_cron_run_id_cron_run_id_fk" FOREIGN KEY ("cron_run_id") REFERENCES "public"."cron_run"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sms_delivery" ADD CONSTRAINT "sms_delivery_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "sms_delivery_status_submittedAt_idx" ON "sms_delivery" USING btree ("status","submitted_at");--> statement-breakpoint
CREATE INDEX "sms_delivery_organizationId_idx" ON "sms_delivery" USING btree ("organization_id");--> statement-breakpoint
ALTER TABLE "cron_run" DROP COLUMN "sends";