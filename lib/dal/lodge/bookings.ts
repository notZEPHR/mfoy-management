import {db} from "@/drizzle";
import {booking} from "@/drizzle/schema/booking-schema";
import {Booking} from "@/types/utils";
import {recentActivity} from "@/drizzle/schema/recent-activity-schema";
import {room} from "@/drizzle/schema/room-schema";
import { and, desc, eq, gte, isNull, lt, sql } from "drizzle-orm";
import {payment} from "@/drizzle/schema/payment-schema";
import {lodgeItem} from "@/drizzle/schema/lodge-item-schema";
import {formatCurrency} from "@/lib/utils";
import {createNotification} from "@/lib/dal/user-notifications";

type QueryBooking = Booking;
type MutateBooking = typeof booking.$inferInsert;
type NewPayment = typeof payment.$inferInsert;
type NewActivity = typeof recentActivity.$inferInsert;

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

// Consumables handed out on every check-in (e.g. a bar of soap) are flagged with
// perCheckInUnits. Decrement each flagged item by its per-check-in amount in a
// single statement, floored at 0 so a depleted supply never blocks a check-in
// (the units >= 0 check constraint would otherwise abort the whole transaction).
// The daily reminder cron picks up anything that dips to its reorder threshold.
const consumeCheckInItems = (tx: Tx, organizationId: string) =>
    tx
        .update(lodgeItem)
        .set({ units: sql`GREATEST(${lodgeItem.units} - ${lodgeItem.perCheckInUnits}, 0)` })
        .where(and(
            eq(lodgeItem.organizationId, organizationId),
            isNull(lodgeItem.deletedAt),
            sql`${lodgeItem.perCheckInUnits} IS NOT NULL`,
        ));

export const createBookingAction = async (data: Omit<MutateBooking, "organizationId" | "createdBy">, organizationId: string, userId: string, userName: string) => {
    await db.transaction(async (tx) => {
        const [bookingRow] = await tx
            .insert(booking)
            .values({...data, organizationId, createdBy: userId})
            .returning({ id: booking.id })

        if (!bookingRow) throw new Error("Booking not created")

        const [roomRow] = await tx
            .select({ number: room.number })
            .from(room)
            .where(and(
                eq(room.organizationId, organizationId),
                eq(room.id, data.roomId)
            ))

        if (!roomRow) throw new Error("Room not found")

        if (data.status === "checked-in") {
            await tx
                .update(room)
                .set({ status: "occupied" })
                .where(and(
                    eq(room.organizationId, organizationId),
                    eq(room.id, data.roomId)
                ))

            // Walk-in created directly as checked-in — consume supplies too.
            await consumeCheckInItems(tx, organizationId)
        }

        const newPayment: NewPayment = {
            organizationId,
            bookingId: bookingRow.id,
            date: data.createdAt ?? new Date(),
            guestName: data.guestName,
            amount: data.amount,
            method: data.paymentMethod,
            createdBy: userId,
        }

        const [paymentRow] = await tx
            .insert(payment)
            .values(newPayment)
            .returning({ id: payment.id })

        if (!paymentRow) throw new Error("Payments not added")

        const newActivity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "bookingCreated",
            title: `Confirmed new Booking for ${data.guestName} for Room ${roomRow.number}`,
        }
        await tx
            .insert(recentActivity)
            .values(newActivity)

        await createNotification(tx, organizationId, {
            type: "bookings",
            message: `New Booking confirmed for ${data.guestName} for Room ${roomRow.number}`,
            href: "/bookings",
        }, userId)

        await createNotification(tx, organizationId, {
            type: "payment",
            message: `Payment of ${formatCurrency(data.amount)} received from ${data.guestName}`,
            href: "/payments",
        }, userId)
    })
}

export const getBookingAction = async (
    organizationId: string,
    year: number,
    month: number,
): Promise<QueryBooking[]> => {
    const startOfMonth = new Date(year, month - 1, 1);
    const startOfNextMonth = new Date(year, month, 1);

    return db
        .select({
            id: booking.id,
            organizationId: booking.organizationId,
            guestName: booking.guestName,
            guestPhone: booking.guestPhone,
            from: booking.from,
            to: booking.to,
            roomId: booking.roomId,
            checkIn: booking.checkIn,
            checkOut: booking.checkOut,
            nights: booking.nights,
            amount: booking.amount,
            status: booking.status,
            paymentMethod: booking.paymentMethod,
            createdBy: booking.createdBy,
            createdAt:booking.createdAt,
            updatedAt:booking.updatedAt,
            deletedAt:booking.deletedAt,
            roomNumber: room.number,
        })
        .from(booking)
        .leftJoin(room, eq(booking.roomId, room.id))
        .where(
            and(
                eq(booking.organizationId, organizationId),
                isNull(booking.deletedAt),
                lt(booking.checkIn, startOfNextMonth),
                gte(booking.checkOut, startOfMonth),
            )
        )
        .orderBy(
            sql`CASE ${booking.status}
                WHEN 'checked-in' THEN 0
                WHEN 'reserved' THEN 1
                WHEN 'checked-out' THEN 2
                WHEN 'cancelled' THEN 3 
            END`,
            desc(booking.checkIn),
        )
}

export const updateBookingAction = async (bookingId: string, organizationId: string, data: Omit<MutateBooking, "id" | "organizationId" | "status">, userId: string, userName: string) => {
    await db.transaction(async (tx) => {
        await tx
            .update(booking)
            .set(data)
            .where(
                and(
                    eq(booking.organizationId, organizationId),
                    eq(booking.id, bookingId)
                )
            )

        const newActivity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "bookingUpdated",
            title: `Updated Booking`,
        }
        await tx
            .insert(recentActivity)
            .values(newActivity)

        await createNotification(tx, organizationId, {
            type: "bookings",
            message: `Booking updated by ${userName}`,
            href: "/bookings",
        }, userId)
    })
}

export const checkInAction = async (bookingId: string, roomId: string, organizationId: string, guestName: string, userId: string, userName: string) => {
    await db.transaction(async (tx) => {
        const [bookingResult] = await tx
            .update(booking)
            .set({ status: "checked-in" })
            .where(
                and(
                    eq(booking.organizationId, organizationId),
                    eq(booking.id, bookingId),
                    eq(booking.status, "reserved")
                )
            )
            .returning({ id: booking.id })

        // Only a reserved booking transitions here. If nothing was updated the
        // booking was already checked in (or cancelled/checked out), so bail
        // before touching the room, activity log, or supplies — otherwise a
        // repeated check-in would decrement consumables again.
        if (!bookingResult) throw new Error("Booking can't be checked in")

        await consumeCheckInItems(tx, organizationId)

        const [roomResults] = await tx
            .update(room)
            .set({ status: "occupied" })
            .where(and(
                eq(room.organizationId, organizationId),
                eq(room.id, roomId)
            ))
            .returning({ roomNumber: room.number })

        if (!roomResults) throw new Error("Room not found")

        const newActivity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "checkIn",
            title: `${guestName} checked in to Room ${roomResults.roomNumber}`,
        }
        await tx
            .insert(recentActivity)
            .values(newActivity)
    })
}

export const checkOutAction = async (bookingId: string, roomId: string, organizationId: string, guestName: string, userId: string, userName: string) => {
    await db.transaction(async (tx) => {
        await tx
            .update(booking)
            .set({ status: "checked-out" })
            .where(
                and(
                    eq(booking.organizationId, organizationId),
                    eq(booking.id, bookingId),
                    eq(booking.status, "checked-in")
                )
            )

        const [roomResults] = await tx
            .update(room)
            .set({ status: "available" })
            .where(and(
                eq(room.organizationId, organizationId),
                eq(room.id, roomId)
            ))
            .returning({ roomNumber: room.number })

        if (!roomResults) throw new Error("Room not found")

        const newActivity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "checkOut",
            title: `${guestName} checked out from Room ${roomResults.roomNumber}`,
        }
        await tx
            .insert(recentActivity)
            .values(newActivity)
    })
}

export const cancelBookingAction = async (bookingId: string, roomId: string, organizationId: string, guestName: string, userId: string, userName: string) => {
    await db.transaction(async (tx) => {
        const [bookingResult] = await tx
            .update(booking)
            .set({ status: "cancelled" })
            .where(
                and(
                    eq(booking.organizationId, organizationId),
                    eq(booking.id, bookingId),
                    eq(booking.status, "reserved")
                )
            )
            .returning({ id: booking.id })

        if (!bookingResult) throw new Error("Booking can't be cancelled")

        const [roomResults] = await tx
            .select({ number: room.number })
            .from(room)
            .where(and(
                eq(room.organizationId, organizationId),
                eq(room.id, roomId)
            ))

        if (!roomResults) throw new Error("Room not found")

        const newActivity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "bookingCancelled",
            title: `Reservation for ${guestName} (Room ${roomResults.number}) cancelled by ${userName}`,
        }
        await tx
            .insert(recentActivity)
            .values(newActivity)
    })
}