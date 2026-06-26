DROP INDEX "inventoryItem_org_sku_uidx";--> statement-breakpoint
ALTER TABLE "expense" ALTER COLUMN "receiver" DROP NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "inventoryItem_org_sku_uidx" ON "inventory_item" USING btree ("organization_id","sku") WHERE "inventory_item"."deleted_at" IS NULL;