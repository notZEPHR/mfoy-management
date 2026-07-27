import {index, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import {organization, user} from "@/drizzle/schema/auth-schema";
import {room} from "@/drizzle/schema/room-schema";
import {staff} from "@/drizzle/schema/staff-schema";
import {shift} from "@/drizzle/schema/shift-schema";
import {bookingStatus, paymentMethod} from "@/drizzle/enums";
import {relations, sql } from "drizzle-orm";
import {payment} from "@/drizzle/schema/payment-schema";

export const booking = pgTable(
    "booking",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        organizationId: text("organization_id")
            .notNull()
            .references(() => organization.id, { onDelete: "cascade" }),
        guestName: text("guest_name").notNull(),
        guestPhone: text("guest_phone").notNull(),
        from: text("from").notNull(),
        to: text("to").notNull(),
        roomId: uuid("room_id")
            .notNull()
            .references(() => room.id, { onDelete: "restrict" }),
        checkIn: timestamp("check_in").notNull(),
        checkOut: timestamp("check_out").notNull(),
        nights: integer("nights").notNull(),
        amount: integer("amount").notNull(),
        status: bookingStatus("status").notNull(),
        paymentMethod: paymentMethod("payment_method").notNull(),
        createdBy: text("created_by").references(() => user.id, {
            onDelete: "set null",
        }),
        // The receptionist who handled this at the front desk (per the log book),
        // and the shift it belonged to. Nullable: older bookings and any imported
        // history with no known receptionist stay unattributed. createdBy remains
        // the manager who entered it.
        handledByStaffId: uuid("handled_by_staff_id").references(() => staff.id, {
            onDelete: "set null",
        }),
        shiftId: uuid("shift_id").references(() => shift.id, {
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
        index("booking_organizationId_idx").on(table.organizationId),
        index("booking_roomId_idx").on(table.roomId),
        index("booking_org_status_idx").on(table.organizationId, table.status),
        index("booking_org_guestName_idx").on(table.organizationId, table.guestName),
        index("booking_org_checkIn_idx").on(table.organizationId, table.checkIn),
        index("booking_org_checkOut_idx").on(table.organizationId, table.checkOut),
        index("booking_org_active_idx").on(table.organizationId).where(sql`${table.deletedAt} IS NULL`),
    ],
);

export const bookingRelations = relations(booking, ({ one, many }) => ({
    organization: one(organization, {
        fields: [booking.organizationId],
        references: [organization.id],
    }),
    room: one(room, {
        fields: [booking.roomId],
        references: [room.id],
    }),
    createdByUser: one(user, {
        fields: [booking.createdBy],
        references: [user.id],
    }),
    payments: many(payment),
}));