import {organization, user} from "@/drizzle/schema/auth-schema";
import {check, index, integer, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import {relations, sql } from "drizzle-orm";

export const lodgeItem = pgTable(
    "lodge_item",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        organizationId: text("organization_id")
            .notNull()
            .references(() => organization.id, { onDelete: "cascade" }),
        name: text("name").notNull(),
        units: integer("units").default(0).notNull(),
        reorderThreshold: integer("reorder_threshold"),
        replaceEveryDays: integer("replace_every_days"),
        perCheckInUnits: integer("per_check_in_units"),
        lastReplacedAt: timestamp("last_replaced_at"),
        lastRemindedAt: timestamp("last_reminded_at"),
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
        uniqueIndex("lodgeItem_org_name_active_unique").on(table.organizationId, sql`lower(${table.name})`).where(sql`${table.deletedAt} IS NULL`),
        index("lodgeItem_org_active_idx").on(table.organizationId).where(sql`${table.deletedAt} IS NULL`),
        check("lodgeItem_units_nonnegative", sql`${table.units} >= 0`),
        check(
            "lodgeItem_reorder_threshold_nonnegative",
            sql`${table.reorderThreshold} IS NULL OR ${table.reorderThreshold} >= 0`,
        ),
        check(
            "lodgeItem_replace_every_days_positive",
            sql`${table.replaceEveryDays} IS NULL OR ${table.replaceEveryDays} > 0`,
        ),
        check(
            "lodgeItem_per_check_in_units_positive",
            sql`${table.perCheckInUnits} IS NULL OR ${table.perCheckInUnits} > 0`,
        ),
    ],
);


export const lodgeItemRelations = relations(
    lodgeItem,
    ({ one }) => ({
        organization: one(organization, {
            fields: [lodgeItem.organizationId],
            references: [organization.id],
        }),
        createdByUser: one(user, {
            fields: [lodgeItem.createdBy],
            references: [user.id],
        }),
    }),
);