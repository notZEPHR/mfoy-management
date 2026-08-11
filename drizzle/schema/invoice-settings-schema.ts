import {integer, pgTable, text, timestamp, uniqueIndex, uuid} from "drizzle-orm/pg-core";
import {organization} from "@/drizzle/schema/auth-schema";
import {relations} from "drizzle-orm";

// One row per organization: the seller's invoice defaults. Business identity and
// numbering live here; each invoice takes a frozen snapshot of these at creation
// so historical invoices never change when the business updates its details.
export const invoiceSettings = pgTable("invoice_settings", {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: text("organization_id")
        .notNull()
        .references(() => organization.id, {onDelete: "cascade"}),
    // Business name is NOT stored here — invoices always snapshot the current
    // organization name at creation, so a rename propagates without going stale.
    businessAddress: text("business_address"),
    businessTin: text("business_tin"),
    businessEmail: text("business_email"),
    defaultTaxRate: integer("default_tax_rate").default(18).notNull(),
    defaultNotes: text("default_notes"),
    invoicePrefix: text("invoice_prefix").default("INV").notNull(),
    // Running counter for the next invoice number, incremented in the create txn.
    nextNumber: integer("next_number").default(1).notNull(),
    // The year `nextNumber` belongs to; when a new year's first invoice is issued
    // the counter resets to 1. Null until the first invoice is created.
    counterYear: integer("counter_year"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
        .defaultNow()
        .$onUpdate(() => new Date())
        .notNull(),
}, (table) => [
    uniqueIndex("invoice_settings_org_uidx").on(table.organizationId),
])

export const invoiceSettingsRelations = relations(invoiceSettings, ({one}) => ({
    organization: one(organization, {
        fields: [invoiceSettings.organizationId],
        references: [organization.id],
    }),
}))
