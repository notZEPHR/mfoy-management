import {date, index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import {organization, user} from "@/drizzle/schema/auth-schema";
import {relations } from "drizzle-orm";
import {shift} from "@/drizzle/schema/shift-schema";
import {staff} from "@/drizzle/schema/staff-schema";

export const rosterAssignment = pgTable(
    "roster_assignment",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        organizationId: text("organization_id")
            .notNull()
            .references(() => organization.id, { onDelete: "cascade" }),
        shiftId: uuid("shift_id")
            .notNull()
            .references(() => shift.id, { onDelete: "cascade" }),
        staffId: uuid("staff_id")
            .notNull()
            .references(() => staff.id, { onDelete: "cascade" }),
        effectiveFrom: date("effective_from").notNull(),
        effectiveTo: date("effective_to"),
        createdBy: text("created_by").references(() => user.id, {
            onDelete: "set null",
        }),
        createdAt: timestamp("created_at").defaultNow().notNull(),
        updatedAt: timestamp("updated_at")
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [
        index("rosterAssignment_org_idx").on(table.organizationId),
        index("rosterAssignment_staff_idx").on(table.staffId),
        // Resolving an assignment: find the row for this shift covering a date.
        index("rosterAssignment_shift_from_idx").on(table.shiftId, table.effectiveFrom),
    ],
);

export const rosterAssignmentRelations = relations(rosterAssignment, ({ one }) => ({
    organization: one(organization, {
        fields: [rosterAssignment.organizationId],
        references: [organization.id],
    }),
    shift: one(shift, {
        fields: [rosterAssignment.shiftId],
        references: [shift.id],
    }),
    staff: one(staff, {
        fields: [rosterAssignment.staffId],
        references: [staff.id],
    }),
}));
