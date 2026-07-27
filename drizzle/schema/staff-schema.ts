import {organization, user} from "@/drizzle/schema/auth-schema";
import {boolean, index, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import {genders, staffRole, staffStatus} from "@/drizzle/enums";
import {relations, sql } from "drizzle-orm";
import {expense} from "@/drizzle/schema/expense-schema";

export const staff = pgTable(
    "staff",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        organizationId: text("organization_id")
            .notNull()
            .references(() => organization.id, { onDelete: "cascade" }),
        userId: text("user_id")
            .references(() => user.id, { onDelete: "set null" }),
        name: text("name").notNull(),
        gender: genders("gender").notNull(),
        role: staffRole("role").notNull(),
        position: text("position"),
        isReceptionist: boolean("is_receptionist").default(false).notNull(),
        status: staffStatus("status").notNull(),
        image: text("image"),
        phone: text("phone").notNull(),
        email: text("email"),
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
        index("staff_organizationId_idx").on(table.organizationId),
        index("staff_org_status_idx").on(table.organizationId, table.status),
        index("staff_org_gender_idx").on(table.organizationId, table.gender),
        index("staff_userId_idx").on(table.userId),
        uniqueIndex("staff_org_userId_uidx").on(table.organizationId, table.userId).where(sql`${table.deletedAt} IS NULL`),
        uniqueIndex("staff_org_email_uidx").on(table.organizationId, table.email).where(sql`${table.deletedAt} IS NULL`),
        index("staff_org_active_idx").on(table.organizationId).where(sql`${table.deletedAt} IS NULL`),
    ],
);



export const staffRelations = relations(staff, ({ one, many }) => ({
    organization: one(organization, {
        fields: [staff.organizationId],
        references: [organization.id],
    }),
    user: one(user, {
        fields: [staff.userId],
        references: [user.id],
    }),
    createdByUser: one(user, {
        fields: [staff.createdBy],
        references: [user.id],
        relationName: "staffCreator",
    }),
    expenses: many(expense, { relationName: "expenseEmployee" }),
}));