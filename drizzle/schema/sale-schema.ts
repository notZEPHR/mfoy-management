import {
    pgTable,
    text,
    timestamp,
    index,
    integer,
    uuid,
} from "drizzle-orm/pg-core";
import { organization, user } from "./auth-schema";
import {inventoryItem} from "@/drizzle/schema/inventory-item-schema";
import {measurements, saleStatus} from "@/drizzle/enums";
import {invoice} from "@/drizzle/schema/invoice-schema";
import {relations, sql } from "drizzle-orm";

export const sale = pgTable(
    "sale",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        organizationId: text("organization_id")
            .notNull()
            .references(() => organization.id, { onDelete: "cascade" }),
        date: timestamp("date").notNull(),
        inventoryItemId: uuid("inventory_item_id").references(
            () => inventoryItem.id,
            { onDelete: "set null" },
        ),
        productName: text("product_name").notNull(),
        quantity: integer("quantity").notNull(),
        measurement: measurements("measurement").notNull(),
        unitPrice: integer("unit_price").notNull(), // selling price at time of sale (snapshot)
        total: integer("total").notNull(),
        status: saleStatus("status").default("completed").notNull(),
        invoiceId: uuid("invoice_id").references(() => invoice.id, {
            onDelete: "set null",
        }),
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
        index("sale_organizationId_idx").on(table.organizationId),
        index("sale_org_date_idx").on(table.organizationId, table.date),
        index("sale_inventoryItemId_idx").on(table.inventoryItemId),
        index("sale_status_idx").on(table.status),
        index("sale_invoiceId_idx").on(table.invoiceId),
        index("sale_org_active_idx").on(table.organizationId).where(sql`${table.deletedAt} IS NULL`)
    ],
);


export const saleRelations = relations(sale, ({ one }) => ({
    organization: one(organization, {
        fields: [sale.organizationId],
        references: [organization.id],
    }),
    inventoryItem: one(inventoryItem, {
        fields: [sale.inventoryItemId],
        references: [inventoryItem.id],
    }),
    invoice: one(invoice, {
        fields: [sale.invoiceId],
        references: [invoice.id],
    }),
    createdByUser: one(user, {
        fields: [sale.createdBy],
        references: [user.id],
    }),
}));