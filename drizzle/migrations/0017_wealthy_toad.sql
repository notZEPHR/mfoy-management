CREATE TABLE "product_type" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" text NOT NULL,
	"name" text NOT NULL,
	"category" "inventory_categories" NOT NULL,
	"attributes" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_by" text,
	"deleted_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "inventory_item" ADD COLUMN "type_id" uuid;--> statement-breakpoint
ALTER TABLE "inventory_item" ADD COLUMN "attributes" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "inventory_item" ADD COLUMN "attributes_key" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "product_type" ADD CONSTRAINT "product_type_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_type" ADD CONSTRAINT "product_type_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "productType_org_name_uidx" ON "product_type" USING btree ("organization_id","name") WHERE "product_type"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "productType_organizationId_idx" ON "product_type" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "productType_org_active_idx" ON "product_type" USING btree ("organization_id") WHERE "product_type"."deleted_at" IS NULL;--> statement-breakpoint
ALTER TABLE "inventory_item" ADD CONSTRAINT "inventory_item_type_id_product_type_id_fk" FOREIGN KEY ("type_id") REFERENCES "public"."product_type"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "inventoryItem_org_type_attrs_uidx" ON "inventory_item" USING btree ("organization_id","type_id","attributes_key") WHERE "inventory_item"."deleted_at" IS NULL;