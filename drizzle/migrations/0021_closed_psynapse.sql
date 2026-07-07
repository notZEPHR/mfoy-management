DROP INDEX "lodgeItem_organizationId_idx";--> statement-breakpoint
ALTER TABLE "lodge_item" ADD COLUMN "reorder_threshold" integer;--> statement-breakpoint
ALTER TABLE "lodge_item" ADD COLUMN "replace_every_days" integer;--> statement-breakpoint
ALTER TABLE "lodge_item" ADD COLUMN "last_replaced_at" timestamp;--> statement-breakpoint
ALTER TABLE "lodge_item" ADD COLUMN "last_reminded_at" timestamp;--> statement-breakpoint
ALTER TABLE "lodge_item" ADD CONSTRAINT "lodgeItem_units_nonnegative" CHECK ("lodge_item"."units" >= 0);--> statement-breakpoint
ALTER TABLE "lodge_item" ADD CONSTRAINT "lodgeItem_reorder_threshold_nonnegative" CHECK ("lodge_item"."reorder_threshold" IS NULL OR "lodge_item"."reorder_threshold" >= 0);--> statement-breakpoint
ALTER TABLE "lodge_item" ADD CONSTRAINT "lodgeItem_replace_every_days_positive" CHECK ("lodge_item"."replace_every_days" IS NULL OR "lodge_item"."replace_every_days" > 0);