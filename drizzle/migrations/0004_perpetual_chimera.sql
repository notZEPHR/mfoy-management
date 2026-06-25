ALTER TYPE "public"."notification_type" ADD VALUE 'rooms' BEFORE 'bookings';--> statement-breakpoint
ALTER TYPE "public"."notification_type" ADD VALUE 'staff' BEFORE 'bookings';--> statement-breakpoint
ALTER TYPE "public"."notification_type" ADD VALUE 'expenses' BEFORE 'bookings';--> statement-breakpoint
ALTER TYPE "public"."notification_type" ADD VALUE 'payment' BEFORE 'bookings';--> statement-breakpoint
ALTER TABLE "staff" ALTER COLUMN "role" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "public"."staff_role";--> statement-breakpoint
CREATE TYPE "public"."staff_role" AS ENUM('owner', 'admin', 'member');--> statement-breakpoint
ALTER TABLE "staff" ALTER COLUMN "role" SET DATA TYPE "public"."staff_role" USING "role"::"public"."staff_role";