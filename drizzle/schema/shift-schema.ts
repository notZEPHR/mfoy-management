import {index, integer, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import {organization, user} from "@/drizzle/schema/auth-schema";
import {relations, sql } from "drizzle-orm";
import {rosterAssignment} from "@/drizzle/schema/roster-assignment-schema";

export const shift = pgTable(
    "shift",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        organizationId: text("organization_id")
            .notNull()
            .references(() => organization.id, { onDelete: "cascade" }),
        name: text("name").notNull(),
        label: text("label"),
        sortOrder: integer("sort_order").default(0).notNull(),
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
        index("shift_organizationId_idx").on(table.organizationId),
        index("shift_org_active_idx").on(table.organizationId).where(sql`${table.deletedAt} IS NULL`),
        uniqueIndex("shift_org_name_uidx").on(table.organizationId, sql`lower(${table.name})`).where(sql`${table.deletedAt} IS NULL`),
    ],
);

export const shiftRelations = relations(shift, ({ one, many }) => ({
    organization: one(organization, {
        fields: [shift.organizationId],
        references: [organization.id],
    }),
    createdByUser: one(user, {
        fields: [shift.createdBy],
        references: [user.id],
    }),
    assignments: many(rosterAssignment),
}));
