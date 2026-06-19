import {organization, user} from "@/drizzle/schema/auth-schema";
import {index, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import {supplier} from "@/drizzle/schema/supplier-schema";
import {expenseType} from "@/drizzle/enums";
import {relations, sql } from "drizzle-orm";
import {staff} from "@/drizzle/schema/staff-schema";

export const expense = pgTable(
    "expense",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        organizationId: text("organization_id")
            .notNull()
            .references(() => organization.id, { onDelete: "cascade" }),
        type: expenseType("type").notNull(),
        date: timestamp("date").notNull(),
        receiver: text("receiver").notNull(),
        supplierId: uuid("supplier_id").references(() => supplier.id, {
            onDelete: "set null",
        }),
        employeeId: uuid("employee_id").references(() => staff.id, {
            onDelete: "set null",
        }),
        amount: integer("amount").notNull(),
        description: text("description"),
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
        index("expense_organizationId_idx").on(table.organizationId),
        index("expense_org_type_idx").on(table.organizationId, table.type),
        index("expense_org_date_idx").on(table.organizationId, table.date),
        index("expense_org_active_idx").on(table.organizationId).where(sql`${table.deletedAt} IS NULL`),
        index("expense_supplierId_idx").on(table.supplierId),
        index("expense_employeeId_idx").on(table.employeeId),
    ],
);

export const expenseRelations = relations(expense, ({ one }) => ({
    organization: one(organization, {
        fields: [expense.organizationId],
        references: [organization.id],
    }),
    supplier: one(supplier, {
        fields: [expense.supplierId],
        references: [supplier.id],
    }),
    employee: one(staff, {
        fields: [expense.employeeId],
        references: [staff.id],
        relationName: "expenseEmployee",
    }),
    createdByUser: one(user, {
        fields: [expense.createdBy],
        references: [user.id],
        relationName: "expenseCreator",
    }),
}));