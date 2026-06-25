ALTER TYPE "public"."notification_type" ADD VALUE 'sales';--> statement-breakpoint
ALTER TABLE "sale" DROP COLUMN "product_name";