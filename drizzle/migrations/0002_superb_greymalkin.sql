ALTER TABLE "recent_activity" ADD COLUMN "type" text NOT NULL;--> statement-breakpoint
CREATE INDEX "recent_activity_org_type_idx" ON "recent_activity" USING btree ("organization_id","type");