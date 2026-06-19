CREATE TYPE "public"."booking_status" AS ENUM('checked-in', 'reserved', 'checked-out', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."countries" AS ENUM('TZ', 'UG', 'KE');--> statement-breakpoint
CREATE TYPE "public"."expense_type" AS ENUM('purchase', 'expense', 'salary');--> statement-breakpoint
CREATE TYPE "public"."inventory_categories" AS ENUM('bulk', 'finishing', 'electrical', 'plumbing', 'fittings', 'tools', 'others');--> statement-breakpoint
CREATE TYPE "public"."maintenance_type" AS ENUM('plumbing', 'electrical', 'hvac', 'carpentry', 'other');--> statement-breakpoint
CREATE TYPE "public"."measurements" AS ENUM('kg', 'pc', 'bgs', 'm', 'lt');--> statement-breakpoint
CREATE TYPE "public"."notification_type" AS ENUM('bookings', 'low-stock-alert', 'maintenance');--> statement-breakpoint
CREATE TYPE "public"."payment_method" AS ENUM('cash', 'bank', 'mobile');--> statement-breakpoint
CREATE TYPE "public"."room_status" AS ENUM('available', 'occupied', 'maintenance');--> statement-breakpoint
CREATE TYPE "public"."room_type" AS ENUM('single', 'self-contained');--> statement-breakpoint
CREATE TYPE "public"."sale_status" AS ENUM('completed', 'pending');--> statement-breakpoint
CREATE TYPE "public"."staff_role" AS ENUM('owner', 'administrator', 'member');--> statement-breakpoint
CREATE TYPE "public"."staff_status" AS ENUM('active', 'on-leave');--> statement-breakpoint
CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp,
	"refresh_token_expires_at" timestamp,
	"scope" text,
	"password" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "invitation" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"email" text NOT NULL,
	"role" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"inviter_id" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "member" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"user_id" text NOT NULL,
	"role" text DEFAULT 'member' NOT NULL,
	"created_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "organization" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"logo" text,
	"created_at" timestamp NOT NULL,
	"metadata" text,
	"type" text NOT NULL,
	CONSTRAINT "organization_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "passkey" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text,
	"public_key" text NOT NULL,
	"user_id" text NOT NULL,
	"credential_id" text NOT NULL,
	"counter" integer NOT NULL,
	"device_type" text NOT NULL,
	"backed_up" boolean NOT NULL,
	"transports" text,
	"created_at" timestamp,
	"aaguid" text
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	"active_organization_id" text,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "two_factor" (
	"id" text PRIMARY KEY NOT NULL,
	"secret" text NOT NULL,
	"backup_codes" text NOT NULL,
	"user_id" text NOT NULL,
	"verified" boolean DEFAULT true
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"two_factor_enabled" boolean DEFAULT false,
	"phone" text,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "supplier" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" text NOT NULL,
	"name" text NOT NULL,
	"contact" text,
	"email" text,
	"phone" text,
	"region" text NOT NULL,
	"country" "countries" NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_by" text,
	"deleted_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "inventory_item" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" text NOT NULL,
	"name" text NOT NULL,
	"sku" text NOT NULL,
	"category" "inventory_categories" NOT NULL,
	"buying_price" integer NOT NULL,
	"selling_price" integer NOT NULL,
	"units" integer DEFAULT 0 NOT NULL,
	"supplier_id" uuid,
	"created_by" text,
	"deleted_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sale" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" text NOT NULL,
	"date" timestamp NOT NULL,
	"inventory_item_id" uuid,
	"product_name" text NOT NULL,
	"quantity" integer NOT NULL,
	"measurement" "measurements" NOT NULL,
	"unit_price" integer NOT NULL,
	"total" integer NOT NULL,
	"status" "sale_status" DEFAULT 'completed' NOT NULL,
	"invoice_id" uuid,
	"created_by" text,
	"deleted_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "expense" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" text NOT NULL,
	"type" "expense_type" NOT NULL,
	"date" timestamp NOT NULL,
	"receiver" text NOT NULL,
	"supplier_id" uuid,
	"employee_id" uuid,
	"amount" integer NOT NULL,
	"description" text,
	"created_by" text,
	"deleted_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "invoice" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" text NOT NULL,
	"invoice_number" text NOT NULL,
	"issue_date" timestamp NOT NULL,
	"due_date" timestamp NOT NULL,
	"business_name" text NOT NULL,
	"business_address" text,
	"business_tin" text,
	"business_email" text,
	"business_bank_name" text,
	"business_bank_account" text,
	"tax_rate" integer DEFAULT 18 NOT NULL,
	"subtotal" integer NOT NULL,
	"tax_amount" integer NOT NULL,
	"total_amount" integer NOT NULL,
	"notes" text,
	"created_by" text,
	"deleted_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "staff" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" text NOT NULL,
	"user_id" text,
	"name" text NOT NULL,
	"role" "staff_role" NOT NULL,
	"status" "staff_status" NOT NULL,
	"image" text,
	"phone" text NOT NULL,
	"email" text,
	"created_by" text,
	"deleted_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "invoice_item" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"invoice_id" uuid NOT NULL,
	"name" text NOT NULL,
	"sku" text,
	"quantity" integer NOT NULL,
	"unit_price" integer NOT NULL,
	"total" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "room" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" text NOT NULL,
	"number" text NOT NULL,
	"type" "room_type" NOT NULL,
	"price" integer NOT NULL,
	"status" "room_status" DEFAULT 'available' NOT NULL,
	"created_by" text,
	"deleted_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "maintenance_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"room_id" uuid NOT NULL,
	"organization_id" text NOT NULL,
	"type" "maintenance_type" NOT NULL,
	"note" text,
	"deleted_at" timestamp,
	"resolved_at" timestamp,
	"created_by" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "booking" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" text NOT NULL,
	"guest_name" text NOT NULL,
	"guest_phone" text NOT NULL,
	"origin_city" text NOT NULL,
	"destination_city" text NOT NULL,
	"room_id" uuid NOT NULL,
	"check_in" timestamp NOT NULL,
	"check_out" timestamp NOT NULL,
	"nights" integer NOT NULL,
	"amount" integer NOT NULL,
	"status" "booking_status" NOT NULL,
	"payment_method" "payment_method" NOT NULL,
	"created_by" text,
	"deleted_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payment" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" text NOT NULL,
	"booking_id" uuid,
	"date" timestamp NOT NULL,
	"guest_name" text NOT NULL,
	"amount" integer NOT NULL,
	"method" "payment_method" NOT NULL,
	"deleted_at" timestamp,
	"created_by" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notification" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" text NOT NULL,
	"type" "notification_type" NOT NULL,
	"message" text NOT NULL,
	"href" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_notification" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"notification_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"read" boolean DEFAULT false NOT NULL,
	"read_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notification_setting" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" text NOT NULL,
	"key" "notification_type" NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitation" ADD CONSTRAINT "invitation_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitation" ADD CONSTRAINT "invitation_inviter_id_user_id_fk" FOREIGN KEY ("inviter_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "member" ADD CONSTRAINT "member_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "member" ADD CONSTRAINT "member_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "passkey" ADD CONSTRAINT "passkey_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "two_factor" ADD CONSTRAINT "two_factor_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supplier" ADD CONSTRAINT "supplier_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supplier" ADD CONSTRAINT "supplier_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inventory_item" ADD CONSTRAINT "inventory_item_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inventory_item" ADD CONSTRAINT "inventory_item_supplier_id_supplier_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."supplier"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inventory_item" ADD CONSTRAINT "inventory_item_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sale" ADD CONSTRAINT "sale_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sale" ADD CONSTRAINT "sale_inventory_item_id_inventory_item_id_fk" FOREIGN KEY ("inventory_item_id") REFERENCES "public"."inventory_item"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sale" ADD CONSTRAINT "sale_invoice_id_invoice_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."invoice"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sale" ADD CONSTRAINT "sale_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expense" ADD CONSTRAINT "expense_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expense" ADD CONSTRAINT "expense_supplier_id_supplier_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."supplier"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expense" ADD CONSTRAINT "expense_employee_id_staff_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expense" ADD CONSTRAINT "expense_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice" ADD CONSTRAINT "invoice_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice" ADD CONSTRAINT "invoice_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff" ADD CONSTRAINT "staff_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff" ADD CONSTRAINT "staff_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff" ADD CONSTRAINT "staff_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice_item" ADD CONSTRAINT "invoice_item_invoice_id_invoice_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."invoice"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "room" ADD CONSTRAINT "room_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "room" ADD CONSTRAINT "room_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "maintenance_log" ADD CONSTRAINT "maintenance_log_room_id_room_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."room"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "maintenance_log" ADD CONSTRAINT "maintenance_log_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "maintenance_log" ADD CONSTRAINT "maintenance_log_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking" ADD CONSTRAINT "booking_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking" ADD CONSTRAINT "booking_room_id_room_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."room"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking" ADD CONSTRAINT "booking_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment" ADD CONSTRAINT "payment_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment" ADD CONSTRAINT "payment_booking_id_booking_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."booking"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment" ADD CONSTRAINT "payment_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification" ADD CONSTRAINT "notification_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_notification" ADD CONSTRAINT "user_notification_notification_id_notification_id_fk" FOREIGN KEY ("notification_id") REFERENCES "public"."notification"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_notification" ADD CONSTRAINT "user_notification_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_setting" ADD CONSTRAINT "notification_setting_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "account_userId_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "invitation_organizationId_idx" ON "invitation" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "invitation_email_idx" ON "invitation" USING btree ("email");--> statement-breakpoint
CREATE INDEX "member_organizationId_idx" ON "member" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "member_userId_idx" ON "member" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "organization_slug_uidx" ON "organization" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "passkey_userId_idx" ON "passkey" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "passkey_credentialID_idx" ON "passkey" USING btree ("credential_id");--> statement-breakpoint
CREATE INDEX "session_userId_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "twoFactor_secret_idx" ON "two_factor" USING btree ("secret");--> statement-breakpoint
CREATE INDEX "twoFactor_userId_idx" ON "two_factor" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" USING btree ("identifier");--> statement-breakpoint
CREATE UNIQUE INDEX "supplier_org_email_uidx" ON "supplier" USING btree ("organization_id","email");--> statement-breakpoint
CREATE INDEX "supplier_organizationId_idx" ON "supplier" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "supplier_status_idx" ON "supplier" USING btree ("status");--> statement-breakpoint
CREATE INDEX "supplier_name_idx" ON "supplier" USING btree ("name");--> statement-breakpoint
CREATE INDEX "supplier_org_active_idx" ON "supplier" USING btree ("organization_id") WHERE "supplier"."deleted_at" IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "inventoryItem_org_sku_uidx" ON "inventory_item" USING btree ("organization_id","sku");--> statement-breakpoint
CREATE INDEX "inventoryItem_organizationId_idx" ON "inventory_item" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "inventoryItem_category_idx" ON "inventory_item" USING btree ("category");--> statement-breakpoint
CREATE INDEX "inventoryItem_supplierId_idx" ON "inventory_item" USING btree ("supplier_id");--> statement-breakpoint
CREATE INDEX "inventoryItem_org_active_idx" ON "inventory_item" USING btree ("organization_id") WHERE "inventory_item"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "sale_organizationId_idx" ON "sale" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "sale_org_date_idx" ON "sale" USING btree ("organization_id","date");--> statement-breakpoint
CREATE INDEX "sale_inventoryItemId_idx" ON "sale" USING btree ("inventory_item_id");--> statement-breakpoint
CREATE INDEX "sale_status_idx" ON "sale" USING btree ("status");--> statement-breakpoint
CREATE INDEX "sale_invoiceId_idx" ON "sale" USING btree ("invoice_id");--> statement-breakpoint
CREATE INDEX "sale_org_active_idx" ON "sale" USING btree ("organization_id") WHERE "sale"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "expense_organizationId_idx" ON "expense" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "expense_org_type_idx" ON "expense" USING btree ("organization_id","type");--> statement-breakpoint
CREATE INDEX "expense_org_date_idx" ON "expense" USING btree ("organization_id","date");--> statement-breakpoint
CREATE INDEX "expense_org_active_idx" ON "expense" USING btree ("organization_id") WHERE "expense"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "expense_supplierId_idx" ON "expense" USING btree ("supplier_id");--> statement-breakpoint
CREATE INDEX "expense_employeeId_idx" ON "expense" USING btree ("employee_id");--> statement-breakpoint
CREATE UNIQUE INDEX "invoice_org_invoiceNumber_uidx" ON "invoice" USING btree ("organization_id","invoice_number");--> statement-breakpoint
CREATE INDEX "invoice_organizationId_idx" ON "invoice" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "invoice_issueDate_idx" ON "invoice" USING btree ("issue_date");--> statement-breakpoint
CREATE INDEX "invoice_org_status_dueDate_idx" ON "invoice" USING btree ("organization_id","due_date");--> statement-breakpoint
CREATE INDEX "invoice_org_active_idx" ON "invoice" USING btree ("organization_id") WHERE "invoice"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "staff_organizationId_idx" ON "staff" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "staff_org_status_idx" ON "staff" USING btree ("organization_id","status");--> statement-breakpoint
CREATE INDEX "staff_userId_idx" ON "staff" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "staff_org_userId_uidx" ON "staff" USING btree ("organization_id","user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "staff_org_email_uidx" ON "staff" USING btree ("organization_id","email");--> statement-breakpoint
CREATE INDEX "staff_org_active_idx" ON "staff" USING btree ("organization_id") WHERE "staff"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "invoiceItem_invoiceId_idx" ON "invoice_item" USING btree ("invoice_id");--> statement-breakpoint
CREATE INDEX "room_organizationId_idx" ON "room" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "room_org_status_idx" ON "room" USING btree ("organization_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "room_org_number_uidx" ON "room" USING btree ("organization_id","number");--> statement-breakpoint
CREATE INDEX "room_org_active_idx" ON "room" USING btree ("organization_id") WHERE "room"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "maintenanceLog_roomId_idx" ON "maintenance_log" USING btree ("room_id");--> statement-breakpoint
CREATE INDEX "maintenanceLog_organizationId_idx" ON "maintenance_log" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "maintenanceLog_org_notDeleted_idx" ON "maintenance_log" USING btree ("organization_id") WHERE "maintenance_log"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "maintenanceLog_room_unresolved_idx" ON "maintenance_log" USING btree ("room_id") WHERE "maintenance_log"."resolved_at" IS NULL;--> statement-breakpoint
CREATE INDEX "booking_organizationId_idx" ON "booking" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "booking_roomId_idx" ON "booking" USING btree ("room_id");--> statement-breakpoint
CREATE INDEX "booking_org_status_idx" ON "booking" USING btree ("organization_id","status");--> statement-breakpoint
CREATE INDEX "booking_org_guestName_idx" ON "booking" USING btree ("organization_id","guest_name");--> statement-breakpoint
CREATE INDEX "booking_org_checkIn_idx" ON "booking" USING btree ("organization_id","check_in");--> statement-breakpoint
CREATE INDEX "booking_org_checkOut_idx" ON "booking" USING btree ("organization_id","check_out");--> statement-breakpoint
CREATE INDEX "booking_org_active_idx" ON "booking" USING btree ("organization_id") WHERE "booking"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "payment_organizationId_idx" ON "payment" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "payment_bookingId_idx" ON "payment" USING btree ("booking_id");--> statement-breakpoint
CREATE INDEX "payment_org_date_idx" ON "payment" USING btree ("organization_id","date");--> statement-breakpoint
CREATE INDEX "payment_org_guestName_idx" ON "payment" USING btree ("organization_id","guest_name");--> statement-breakpoint
CREATE INDEX "payment_org_method_idx" ON "payment" USING btree ("organization_id","method");--> statement-breakpoint
CREATE INDEX "payment_org_active_idx" ON "payment" USING btree ("organization_id") WHERE "payment"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "notification_organizationId_idx" ON "notification" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "notification_org_createdAt_idx" ON "notification" USING btree ("organization_id","created_at");--> statement-breakpoint
CREATE INDEX "userNotification_userId_idx" ON "user_notification" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "userNotification_notificationId_idx" ON "user_notification" USING btree ("notification_id");--> statement-breakpoint
CREATE UNIQUE INDEX "userNotification_user_notification_uidx" ON "user_notification" USING btree ("user_id","notification_id");--> statement-breakpoint
CREATE INDEX "userNotification_user_read_idx" ON "user_notification" USING btree ("user_id","read");--> statement-breakpoint
CREATE UNIQUE INDEX "notificationSetting_org_key_uidx" ON "notification_setting" USING btree ("organization_id","key");--> statement-breakpoint
CREATE INDEX "notificationSetting_organizationId_idx" ON "notification_setting" USING btree ("organization_id");