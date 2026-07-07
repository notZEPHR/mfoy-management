import {organization, user} from "@/drizzle/schema/auth-schema";
import {index, integer, pgTable, text, timestamp, uniqueIndex, uuid, jsonb } from "drizzle-orm/pg-core";
import {supplier} from "@/drizzle/schema/supplier-schema";
import {inventoryCategories, measurements} from "@/drizzle/enums";
import {relations, sql } from "drizzle-orm";
import {sale} from "@/drizzle/schema/sale-schema";
import { productType } from "@/drizzle/schema/product-type-schema";

export const inventoryItem = pgTable(
    "inventory_item",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        organizationId: text("organization_id")
            .notNull()
            .references(() => organization.id, { onDelete: "cascade" }),
        name: text("name").notNull(),
        sku: text("sku").notNull(),
        category: inventoryCategories("category").notNull(),
        typeId: uuid("type_id").references(() => productType.id, {
            onDelete: "restrict",
        }),
        attributes: jsonb("attributes").$type<Record<string, string>>().default({}).notNull(),
        attributesKey: text("attributes_key").default("").notNull(),
        buyingPrice: integer("buying_price").notNull(),
        sellingPrice: integer("selling_price").notNull(),
        units: integer("units").default(0).notNull(),
        measurement: measurements("measurement").notNull(),
        supplierId: uuid("supplier_id").references(() => supplier.id, {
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
        uniqueIndex("inventoryItem_org_sku_uidx").on(table.organizationId, table.sku).where(sql`${table.deletedAt} IS NULL`),
        uniqueIndex("inventoryItem_org_type_attrs_uidx").on(table.organizationId, table.typeId, table.attributesKey).where(sql`${table.deletedAt} IS NULL`),
        index("inventoryItem_organizationId_idx").on(table.organizationId),
        index("inventoryItem_category_idx").on(table.category),
        index("inventoryItem_supplierId_idx").on(table.supplierId),
        index("inventoryItem_org_active_idx").on(table.organizationId).where(sql`${table.deletedAt} IS NULL`),
    ],
);


export const inventoryItemRelations = relations(
    inventoryItem,
    ({ one, many }) => ({
        organization: one(organization, {
            fields: [inventoryItem.organizationId],
            references: [organization.id],
        }),
        supplier: one(supplier, {
            fields: [inventoryItem.supplierId],
            references: [supplier.id],
        }),
        createdByUser: one(user, {
            fields: [inventoryItem.createdBy],
            references: [user.id],
        }),
        productType: one(productType, {
            fields: [inventoryItem.typeId],
            references: [productType.id],
        }),
        sales: many(sale),
    }),
);