import { organization, user } from "@/drizzle/schema/auth-schema";
import { index, jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { inventoryCategories } from "@/drizzle/enums";
import { relations, sql } from "drizzle-orm";

export type AttributeDef = {
    key: string;
    label: string;
    kind: "select" | "text";
    options?: string[];
};

export const productType = pgTable(
    "product_type",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        organizationId: text("organization_id")
            .notNull()
            .references(() => organization.id, { onDelete: "cascade" }),
        name: text("name").notNull(),
        category: inventoryCategories("category").notNull(),
        attributes: jsonb("attributes").$type<AttributeDef[]>().default([]).notNull(),
        createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
        deletedAt: timestamp("deleted_at"),
        createdAt: timestamp("created_at").defaultNow().notNull(),
        updatedAt: timestamp("updated_at")
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [
        uniqueIndex("productType_org_name_uidx")
            .on(table.organizationId, table.name)
            .where(sql`${table.deletedAt} IS NULL`),
        index("productType_organizationId_idx").on(table.organizationId),
        index("productType_org_active_idx")
            .on(table.organizationId)
            .where(sql`${table.deletedAt} IS NULL`),
    ],
);

export const productTypeRelations = relations(productType, ({ one }) => ({
    organization: one(organization, {
        fields: [productType.organizationId],
        references: [organization.id],
    }),
    createdByUser: one(user, {
        fields: [productType.createdBy],
        references: [user.id],
    }),
}));