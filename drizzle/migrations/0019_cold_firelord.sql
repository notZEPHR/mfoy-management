CREATE TABLE "lodge_item" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" text NOT NULL,
	"name" text NOT NULL,
	"units" integer DEFAULT 0 NOT NULL,
	"created_by" text,
	"deleted_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "lodge_item" ADD CONSTRAINT "lodge_item_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lodge_item" ADD CONSTRAINT "lodge_item_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "lodgeItem_org_name_active_unique" ON "lodge_item" USING btree ("organization_id",lower("name")) WHERE "lodge_item"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "lodgeItem_organizationId_idx" ON "lodge_item" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "lodgeItem_org_active_idx" ON "lodge_item" USING btree ("organization_id") WHERE "lodge_item"."deleted_at" IS NULL;