import {db} from "@/drizzle";
import {booking} from "@/drizzle/schema/booking-schema";
import {Booking} from "@/types/utils";
import {recentActivity} from "@/drizzle/schema/recent-activity-schema";
import {room} from "@/drizzle/schema/room-schema";
import { and, desc, eq, gte, isNull, lt, inArray, notInArray, sql } from "drizzle-orm";
import {payment} from "@/drizzle/schema/payment-schema";
import {lodgeItem} from "@/drizzle/schema/lodge-item-schema";
import {staff} from "@/drizzle/schema/staff-schema";
import {formatCurrency, nightsBetween, deriveBookingStatus} from "@/lib/utils";
import {createNotification} from "@/lib/dal/user-notifications";
import {buildChanges, snapshot} from "@/lib/audit";

type QueryBooking = Booking;
type MutateBooking = typeof booking.$inferInsert;
type NewPayment = typeof payment.$inferInsert;
type NewActivity = typeof recentActivity.$inferInsert;

const BOOKING_FIELDS = ["guestName", "guestPhone", "from", "to", "roomId", "checkIn", "checkOut", "nights", "amount", "paymentMethod", "handledByStaffId", "status"] as const

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** One validated import row: room as a number, status/nights/amount derived here. */
export type ImportBookingRow = {
    guestName: string
    guestPhone: string
    from: string
    to: string
    roomNumber: string
    checkIn: string
    checkOut: string
    paymentMethod: "cash" | "bank" | "mobile"
}

export type BookingImportResult =
    | { ok: true; inserted: number }
    | { ok: false; reason: "unknown-rooms"; numbers: string[] }
    | { ok: false; reason: "overlaps"; conflicts: string[] }

const rangesOverlap = (aIn: number, aOut: number, bIn: number, bOut: number): boolean =>
    aIn < bOut && bIn < aOut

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

        // The receptionist this booking is attributed to, for the activity log.
        let handledByName: string | null = null
        if (data.handledByStaffId) {
            const [r] = await tx
                .select({ name: staff.name })
                .from(staff)
                .where(and(eq(staff.organizationId, organizationId), eq(staff.id, data.handledByStaffId)))
            handledByName = r?.name ?? null
        }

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
            handledByStaffId: data.handledByStaffId ?? null,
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
            title: `Confirmed new Booking for ${data.guestName} for Room ${roomRow.number}${handledByName ? ` — handled by ${handledByName}` : ""}`,
            metadata: {
                entity: "booking",
                entityId: bookingRow.id,
                action: "create",
                label: `${data.guestName} · Room ${roomRow.number}`,
                after: snapshot(data as Record<string, unknown>, [...BOOKING_FIELDS]),
            },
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

/**
 * Inserts a validated batch of bookings atomically. The room is re-resolved by
 * number, nights/amount/status are all derived here (never trusted from the
 * sheet), and every booking gets a payment row. A currently checked-in booking
 * marks its room occupied; nothing consumes check-in inventory, because an
 * imported stay's supplies were already used at the real check-in, not now.
 * Overlapping stays for one room — within the batch or against existing
 * bookings — reject the whole file, since it cannot be imported in part.
 */
export const importBookings = async (
    rows: ImportBookingRow[],
    organizationId: string,
    userId: string,
    userName: string,
    handledByStaffId: string | null = null,
): Promise<BookingImportResult> => {
    return db.transaction(async (tx): Promise<BookingImportResult> => {
        const now = new Date()

        // Resolve room numbers against live rooms (number is unique per org).
        const activeRooms = await tx
            .select({ id: room.id, number: room.number, price: room.price })
            .from(room)
            .where(and(eq(room.organizationId, organizationId), isNull(room.deletedAt)))

        const roomByNumber = new Map(activeRooms.map((r) => [r.number.trim().toLowerCase(), r]))

        const unknown = [...new Set(
            rows.filter((r) => !roomByNumber.has(r.roomNumber.trim().toLowerCase())).map((r) => r.roomNumber)
        )]
        if (unknown.length > 0) return { ok: false, reason: "unknown-rooms", numbers: unknown }

        // Prepare each row with its resolved room and derived figures.
        const prepared = rows.map((r) => {
            const resolved = roomByNumber.get(r.roomNumber.trim().toLowerCase())!
            const nights = nightsBetween(r.checkIn, r.checkOut)
            return {
                row: r,
                roomId: resolved.id,
                roomNumber: resolved.number,
                checkIn: new Date(r.checkIn),
                checkOut: new Date(r.checkOut),
                nights,
                amount: nights * resolved.price,
                status: deriveBookingStatus(r.checkIn, r.checkOut, now),
            }
        })

        // Overlap check: against existing bookings for the same rooms (cancelled
        // ones have freed the room) and within the batch itself. A direct API call
        // could carry batch overlaps the client preview would have caught.
        const roomIds = [...new Set(prepared.map((p) => p.roomId))]
        const existing = await tx
            .select({ roomId: booking.roomId, checkIn: booking.checkIn, checkOut: booking.checkOut, guestName: booking.guestName })
            .from(booking)
            .where(and(
                eq(booking.organizationId, organizationId),
                isNull(booking.deletedAt),
                // A cancelled or no-show booking has freed the room, so it can't conflict.
                notInArray(booking.status, ["cancelled", "no-show"]),
                inArray(booking.roomId, roomIds),
            ))

        const conflicts: string[] = []
        prepared.forEach((p, i) => {
            const aIn = p.checkIn.getTime()
            const aOut = p.checkOut.getTime()

            for (const e of existing) {
                if (e.roomId !== p.roomId) continue
                if (rangesOverlap(aIn, aOut, e.checkIn.getTime(), e.checkOut.getTime())) {
                    conflicts.push(`Room ${p.roomNumber}: ${p.row.guestName} overlaps ${e.guestName}'s existing booking`)
                }
            }
            for (let j = i + 1; j < prepared.length; j++) {
                const q = prepared[j]!
                if (q.roomId !== p.roomId) continue
                if (rangesOverlap(aIn, aOut, q.checkIn.getTime(), q.checkOut.getTime())) {
                    conflicts.push(`Room ${p.roomNumber}: ${p.row.guestName} and ${q.row.guestName} overlap`)
                }
            }
        })
        if (conflicts.length > 0) return { ok: false, reason: "overlaps", conflicts: [...new Set(conflicts)] }

        const insertedBookings = await tx
            .insert(booking)
            .values(prepared.map((p) => ({
                organizationId,
                guestName: p.row.guestName,
                guestPhone: p.row.guestPhone,
                from: p.row.from,
                to: p.row.to,
                roomId: p.roomId,
                checkIn: p.checkIn,
                checkOut: p.checkOut,
                nights: p.nights,
                amount: p.amount,
                status: p.status,
                paymentMethod: p.row.paymentMethod,
                // The whole file is one shift's work, so every row shares the one
                // receptionist the manager chose (null when importing history with
                // no known receptionist). Imports carry no shift.
                handledByStaffId,
                createdBy: userId,
            })))
            .returning({ id: booking.id })

        // One payment per booking, dated to the stay's check-in.
        await tx.insert(payment).values(prepared.map((p, i) => ({
            organizationId,
            bookingId: insertedBookings[i]!.id,
            date: p.checkIn,
            guestName: p.row.guestName,
            amount: p.amount,
            method: p.row.paymentMethod,
            handledByStaffId,
            createdBy: userId,
        })))

        // Rooms with a currently checked-in guest are occupied now.
        const occupiedRoomIds = [...new Set(prepared.filter((p) => p.status === "checked-in").map((p) => p.roomId))]
        if (occupiedRoomIds.length > 0) {
            await tx
                .update(room)
                .set({ status: "occupied" })
                .where(and(eq(room.organizationId, organizationId), inArray(room.id, occupiedRoomIds)))
        }

        const activity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "bookingImported",
            title: `Imported ${rows.length} booking${rows.length === 1 ? "" : "s"}`,
            metadata: { entity: "booking", action: "import", count: rows.length },
        }
        await tx.insert(recentActivity).values(activity)

        await createNotification(tx, organizationId, {
            type: "bookings",
            message: `${rows.length} booking${rows.length === 1 ? "" : "s"} imported by ${userName}`,
            href: "/bookings",
        }, userId)

        return { ok: true, inserted: rows.length }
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
            handledByStaffId: booking.handledByStaffId,
            shiftId: booking.shiftId,
            createdAt:booking.createdAt,
            updatedAt:booking.updatedAt,
            deletedAt:booking.deletedAt,
            roomNumber: room.number,
            handledByName: staff.name,
        })
        .from(booking)
        .leftJoin(room, eq(booking.roomId, room.id))
        .leftJoin(staff, eq(booking.handledByStaffId, staff.id))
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
                WHEN 'no-show' THEN 3
                WHEN 'cancelled' THEN 4
            END`,
            desc(booking.checkIn),
        )
}

export const updateBookingAction = async (bookingId: string, organizationId: string, data: Omit<MutateBooking, "id" | "organizationId" | "status">, userId: string, userName: string) => {
    await db.transaction(async (tx) => {
        const [before] = await tx
            .select()
            .from(booking)
            .where(and(eq(booking.organizationId, organizationId), eq(booking.id, bookingId)))

        await tx
            .update(booking)
            .set(data)
            .where(
                and(
                    eq(booking.organizationId, organizationId),
                    eq(booking.id, bookingId)
                )
            )

        // Keep the receipt's receptionist in step with the booking's when it is
        // edited, so a correction on the booking flows through to the payment.
        if (data.handledByStaffId !== undefined) {
            await tx
                .update(payment)
                .set({ handledByStaffId: data.handledByStaffId })
                .where(and(eq(payment.organizationId, organizationId), eq(payment.bookingId, bookingId)))
        }

        const newActivity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "bookingUpdated",
            title: `Updated Booking`,
            metadata: {
                entity: "booking",
                entityId: bookingId,
                action: "update",
                label: before?.guestName ?? undefined,
                changes: buildChanges(before as Record<string, unknown>, data as Record<string, unknown>, [...BOOKING_FIELDS]),
            },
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
            metadata: {
                entity: "booking",
                entityId: bookingId,
                action: "status",
                label: `${guestName} · Room ${roomResults.roomNumber}`,
                changes: [{ field: "status", from: "reserved", to: "checked-in" }],
            },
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
            metadata: {
                entity: "booking",
                entityId: bookingId,
                action: "status",
                label: `${guestName} · Room ${roomResults.roomNumber}`,
                changes: [{ field: "status", from: "checked-in", to: "checked-out" }],
            },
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
            metadata: {
                entity: "booking",
                entityId: bookingId,
                action: "status",
                label: `${guestName} · Room ${roomResults.number}`,
                changes: [{ field: "status", from: "reserved", to: "cancelled" }],
            },
        }
        await tx
            .insert(recentActivity)
            .values(newActivity)
    })
}

/**
 * Marks a single reserved booking as a no-show (guest never arrived). Only a
 * reserved booking qualifies. The room was never held, so nothing there changes;
 * the payment stays put (a no-show forfeits it), matching the cancel flow.
 */
export const markNoShowAction = async (bookingId: string, roomId: string, organizationId: string, guestName: string, userId: string, userName: string) => {
    await db.transaction(async (tx) => {
        const [bookingResult] = await tx
            .update(booking)
            .set({ status: "no-show" })
            .where(
                and(
                    eq(booking.organizationId, organizationId),
                    eq(booking.id, bookingId),
                    eq(booking.status, "reserved")
                )
            )
            .returning({ id: booking.id })

        if (!bookingResult) throw new Error("Only a reserved booking can be marked as a no-show")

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
            type: "bookingNoShow",
            title: `${guestName} (Room ${roomResults.number}) marked as a no-show by ${userName}`,
            metadata: {
                entity: "booking",
                entityId: bookingId,
                action: "status",
                label: `${guestName} · Room ${roomResults.number}`,
                changes: [{ field: "status", from: "reserved", to: "no-show" }],
            },
        }
        await tx
            .insert(recentActivity)
            .values(newActivity)
    })
}

/**
 * Bulk-expires reservations whose entire stay window has passed without a
 * check-in, flipping them to "no-show". Runs across all orgs from the daily cron.
 * Idempotent — a booking already moved off "reserved" no longer matches, so a
 * re-run is a no-op. Payments are left untouched (forfeited). Returns the count.
 */
export const expireLapsedReservations = async (now: Date = new Date()): Promise<number> => {
    const updated = await db
        .update(booking)
        .set({ status: "no-show" })
        .where(and(
            eq(booking.status, "reserved"),
            isNull(booking.deletedAt),
            lt(booking.checkOut, now),
        ))
        .returning({ id: booking.id })

    return updated.length
}