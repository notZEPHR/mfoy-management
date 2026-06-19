import {
    pgTable,
    text,
    timestamp,
    index,
    uniqueIndex,
    uuid,
} from "drizzle-orm/pg-core";
import { organization, user } from "./auth-schema";
import {countries} from "@/drizzle/enums";
import {relations, sql } from "drizzle-orm";
import {inventoryItem} from "@/drizzle/schema/inventory-item-schema";
import {expense} from "@/drizzle/schema/expense-schema";

export const supplier = pgTable(
    "supplier",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        organizationId: text("organization_id")
            .notNull()
            .references(() => organization.id, { onDelete: "cascade" }),
        name: text("name").notNull(),
        contact: text("contact"),
        email: text("email"),
        phone: text("phone"),
        region: text("region").notNull(),
        country: countries("country").notNull(),
        status: text("status").default("active").notNull(),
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
        uniqueIndex("supplier_org_email_uidx").on(table.organizationId, table.email),
        index("supplier_organizationId_idx").on(table.organizationId),
        index("supplier_status_idx").on(table.status),
        index("supplier_name_idx").on(table.name),
        index("supplier_org_active_idx").on(table.organizationId).where(sql`${table.deletedAt} IS NULL`)
    ],
);

export const supplierRelations = relations(supplier, ({ one, many }) => ({
    organization: one(organization, {
        fields: [supplier.organizationId],
        references: [organization.id],
    }),
    createdByUser: one(user, {
        fields: [supplier.createdBy],
        references: [user.id],
    }),
    inventoryItems: many(inventoryItem),
    expenses: many(expense),
}));