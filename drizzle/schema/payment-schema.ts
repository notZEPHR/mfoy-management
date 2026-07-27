import {organization, user} from "@/drizzle/schema/auth-schema";
import {index, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import {booking} from "@/drizzle/schema/booking-schema";
import {staff} from "@/drizzle/schema/staff-schema";
import {paymentMethod} from "@/drizzle/enums";
import {relations, sql } from "drizzle-orm";

export const payment = pgTable(
    "payment",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        organizationId: text("organization_id")
            .notNull()
            .references(() => organization.id, { onDelete: "cascade" }),
        bookingId: uuid("booking_id").references(() => booking.id, {
            onDelete: "set null",
        }),
        date: timestamp("date").notNull(),
        guestName: text("guest_name").notNull(),
        amount: integer("amount").notNull(),
        method: paymentMethod("method").notNull(),
        // The receptionist this receipt is attributed to (mirrors the booking's).
        // Nullable for history with no known receptionist.
        handledByStaffId: uuid("handled_by_staff_id").references(() => staff.id, {
            onDelete: "set null",
        }),
        deletedAt: timestamp("deleted_at"),
        createdBy: text("created_by").references(() => user.id, {
            onDelete: "set null",
        }),
        createdAt: timestamp("created_at").defaultNow().notNull(),
    },
    (table) => [
        index("payment_organizationId_idx").on(table.organizationId),
        index("payment_bookingId_idx").on(table.bookingId),
        index("payment_org_date_idx").on(table.organizationId, table.date),
        index("payment_org_guestName_idx").on(table.organizationId, table.guestName),
        index("payment_org_method_idx").on(table.organizationId, table.method),
        index("payment_org_active_idx").on(table.organizationId).where(sql`${table.deletedAt} IS NULL`)
    ],
);

export const paymentRelations = relations(payment, ({ one }) => ({
    organization: one(organization, {
        fields: [payment.organizationId],
        references: [organization.id],
    }),
    booking: one(booking, {
        fields: [payment.bookingId],
        references: [booking.id],
    }),
    createdByUser: one(user, {
        fields: [payment.createdBy],
        references: [user.id],
    }),
}));