import {index, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import {invoice} from "@/drizzle/schema/invoice-schema";
import { relations } from "drizzle-orm";

export const invoiceItem = pgTable(
    "invoice_item",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        invoiceId: uuid("invoice_id")
            .notNull()
            .references(() => invoice.id, { onDelete: "cascade" }),
        name: text("name").notNull(),
        sku: text("sku"),
        quantity: integer("quantity").notNull(),
        unitPrice: integer("unit_price").notNull(),
        total: integer("total").notNull(),
        createdAt: timestamp("created_at").defaultNow().notNull(),
    },
    (table) => [index("invoiceItem_invoiceId_idx").on(table.invoiceId)],
);

export const invoiceItemRelations = relations(invoiceItem, ({ one }) => ({
        invoice: one(invoice, {
                fields: [invoiceItem.invoiceId],
                references: [invoice.id],
        }),
}));