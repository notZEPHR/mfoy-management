import {db} from "@/drizzle";
import {booking} from "@/drizzle/schema/booking-schema";
import {Booking} from "@/types/utils";
import {recentActivity} from "@/drizzle/schema/recent-activity-schema";
import {room} from "@/drizzle/schema/room-schema";
import { and, eq, isNull } from "drizzle-orm";

type QueryBooking = Booking;
type MutateBooking = typeof booking.$inferInsert;
type NewActivity = typeof recentActivity.$inferInsert;

export const createBookingAction = async (data: Omit<MutateBooking, "organizationId" | "createdBy">, organizationId: string, userId: string, userName: string) => {
    await db.transaction(async (tx) => {
        await tx
            .insert(booking)
            .values({...data, organizationId, createdBy: userId})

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
        }

        const newActivity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "booking",
            title: `New Booking confirmed for ${data.guestName} in Room ${roomRow.number}`,
        }
        await tx
            .insert(recentActivity)
            .values(newActivity)
    })
}

export const getBookingAction = async (organizationId: string): Promise<QueryBooking[]> => {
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
                isNull(booking.deletedAt)
            )
        )
}

export const updateBookingAction = async (bookingId: string, organizationId: string, data: Omit<MutateBooking, "id" | "organizationId">, userId: string, userName: string) => {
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
            type: "success",
            title: `Booking updated by ${userName}`,
        }
        await tx
            .insert(recentActivity)
            .values(newActivity)
    })
}

export const checkInAction = async (bookingId: string, roomId: string, organizationId: string, guestName: string, userId: string, userName: string) => {
    await db.transaction(async (tx) => {
        await tx
            .update(booking)
            .set({ status: "checked-in" })
            .where(
                and(
                    eq(booking.organizationId, organizationId),
                    eq(booking.id, bookingId),
                    eq(booking.status, "reserved")
                )
            )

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
            type: "success",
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
            type: "success",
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
            type: "success",
            title: `Reservation for ${guestName} (Room ${roomResults.number}) cancelled by ${userName}`,
        }
        await tx
            .insert(recentActivity)
            .values(newActivity)
    })
}