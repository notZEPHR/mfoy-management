import {organization, user} from "@/drizzle/schema/auth-schema";
import {relations, sql } from "drizzle-orm";
import {index, integer, pgTable, text, timestamp, uniqueIndex, uuid} from "drizzle-orm/pg-core";
import {invoiceItem} from "@/drizzle/schema/invoice-item-schema";
import {sale} from "@/drizzle/schema/sale-schema";

export const invoice = pgTable(
    "invoice",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        organizationId: text("organization_id")
            .notNull()
            .references(() => organization.id, { onDelete: "cascade" }),
        invoiceNumber: text("invoice_number").notNull(),
        issueDate: timestamp("issue_date").notNull(),
        dueDate: timestamp("due_date").notNull(),
        businessName: text("business_name").notNull(),
        businessAddress: text("business_address"),
        businessTin: text("business_tin"),
        businessEmail: text("business_email"),
        businessBankName: text("business_bank_name"),
        businessBankAccount: text("business_bank_account"),
        taxRate: integer("tax_rate").default(18).notNull(),
        subtotal: integer("subtotal").notNull(),
        taxAmount: integer("tax_amount").notNull(),
        totalAmount: integer("total_amount").notNull(),
        notes: text("notes"),
        createdBy: text("created_by").references(() => user.id, {
            onDelete: "set null",
        }),
        deletedAt: timestamp("deleted_at"),
        createdAt: timestamp("created_at").defaultNow().notNull(),
        updatedAt: timestamp("updated_at")
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [
        uniqueIndex("invoice_org_invoiceNumber_uidx").on(table.organizationId, table.invoiceNumber),
        index("invoice_organizationId_idx").on(table.organizationId),
        index("invoice_issueDate_idx").on(table.issueDate),
        index("invoice_org_status_dueDate_idx").on(table.organizationId, table.dueDate),
        index("invoice_org_active_idx").on(table.organizationId).where(sql`${table.deletedAt} IS NULL`),
    ],
);

export const invoiceRelations = relations(invoice, ({ one, many }) => ({
    organization: one(organization, {
        fields: [invoice.organizationId],
        references: [organization.id],
    }),
    items: many(invoiceItem),
    sales: many(sale),
    createdByUser: one(user, {
        fields: [invoice.createdBy],
        references: [user.id],
    }),
}));