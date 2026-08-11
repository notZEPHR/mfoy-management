import {boolean, index, integer, pgTable, text, timestamp, uuid} from "drizzle-orm/pg-core";
import {organization} from "@/drizzle/schema/auth-schema";
import {relations} from "drizzle-orm";
import type {PaymentAccountType} from "@/lib/invoice";

// An account the business can be paid into — a bank account or a mobile-money
// number. The owner manages this list in Settings; `showByDefault` accounts are
// pre-selected when creating an invoice, and the chosen ones are snapshotted onto
// the invoice. Distinct from the `paymentMethod` enum (cash/bank/mobile), which
// describes how a single transaction was paid.
export const paymentAccount = pgTable("payment_account", {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: text("organization_id")
        .notNull()
        .references(() => organization.id, {onDelete: "cascade"}),
    type: text("type").$type<PaymentAccountType>().notNull(),
    label: text("label").notNull(),
    accountName: text("account_name"),
    number: text("number").notNull(),
    showByDefault: boolean("show_by_default").default(true).notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
        .defaultNow()
        .$onUpdate(() => new Date())
        .notNull(),
}, (table) => [
    index("payment_account_org_idx").on(table.organizationId),
])

export const paymentAccountRelations = relations(paymentAccount, ({one}) => ({
    organization: one(organization, {
        fields: [paymentAccount.organizationId],
        references: [organization.id],
    }),
}))
