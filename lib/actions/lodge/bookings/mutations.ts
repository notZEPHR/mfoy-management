'use server'

import {
    cancelBookingAction,
    checkInAction,
    checkOutAction,
    createBookingAction,
    updateBookingAction,
    markNoShowAction,
    importBookings,
    type ImportBookingRow,
    type BookingImportResult,
} from "@/lib/dal/lodge/bookings";
import {requirePermission} from "@/lib/permissions/resolve";
import {BookingValues} from "@/app/(root)/(lodge)/bookings/_components/booking-form";
import {BookingImportRowSchema, type BookingImportRow} from "@/lib/import/booking-import";
import z from "zod";

// The client validates before calling, but a Server Function is a public
// endpoint: it must not trust that the payload passed through the form.
const ImportPayloadSchema = z.array(BookingImportRowSchema).min(1).max(1000);

export const addBooking = async (data: BookingValues) => {
    const {organizationId, userId, userName} = await requirePermission("bookings", "create")

    const payload = {...data, checkIn: new Date(data.checkIn), checkOut: new Date(data.checkOut)}

    try {
        await createBookingAction(payload, organizationId, userId, userName)
    } catch (error) {
        console.error("Error creating booking:", error)
        throw error
    }
};

export const importBookingRows = async (
    rows: BookingImportRow[],
    handledByStaffId?: string | null,
): Promise<BookingImportResult> => {
    const {organizationId, userId, userName} = await requirePermission("bookings", "create")

    const parsed = ImportPayloadSchema.safeParse(rows)
    if (!parsed.success) throw new Error("The uploaded data was not in the expected format.")

    const payload: ImportBookingRow[] = parsed.data.map((row) => ({
        guestName: row.guestName,
        guestPhone: row.guestPhone,
        from: row.from,
        to: row.to,
        roomNumber: row.roomNumber,
        checkIn: row.checkIn,
        checkOut: row.checkOut,
        paymentMethod: row.paymentMethod,
    }))

    return importBookings(payload, organizationId, userId, userName, handledByStaffId ?? null)
};

export const updateBooking = async (data: BookingValues) => {
    const {organizationId, userId, userName} = await requirePermission("bookings", "edit")

    if (!data.id) throw new Error("Booking ID is required")

    // status is dropped, not passed through: check in / check out / cancel own those
    // transitions and carry the side effects (room state, supply consumption) with them.
    const {id, status: _status, ...updatedData} = data
    const payload = {...updatedData, checkIn: new Date(data.checkIn), checkOut: new Date(data.checkOut)}

    try {
        return await updateBookingAction(id, organizationId, payload, userId, userName)
    } catch (error) {
        console.error("Error updating booking:", error)
        throw error
    }
}

export const checkIn = async (bookingId?: string, roomId?: string, guestName?: string) => {
    const {organizationId, userId, userName} = await requirePermission("bookings", "edit")

    if (!bookingId || !roomId || !guestName) throw new Error("Booking parameters are required")

    try {
        return await checkInAction(bookingId, roomId, organizationId, guestName, userId, userName)
    } catch (error) {
        console.error("Error checking in guest:", error)
        throw error
    }
}

export const checkOut = async (bookingId?: string, roomId?: string, guestName?: string) => {
    const {organizationId, userId, userName} = await requirePermission("bookings", "edit")

    if (!bookingId || !roomId || !guestName) throw new Error("Booking parameters are required")

    try {
        return await checkOutAction(bookingId, roomId, organizationId, guestName, userId, userName)
    } catch (error) {
        console.error("Error checking out guest:", error)
        throw error
    }
}

export const cancelBooking = async (bookingId?: string, roomId?: string, guestName?: string) => {
    const {organizationId, userId, userName} = await requirePermission("bookings", "edit")

    if (!bookingId || !roomId || !guestName) throw new Error("Booking parameters are required")

    try {
        return await cancelBookingAction(bookingId, roomId, organizationId, guestName, userId, userName)
    } catch (error) {
        console.error("Error cancelling reservation:", error)
        throw error
    }
}

export const markNoShow = async (bookingId?: string, roomId?: string, guestName?: string) => {
    const {organizationId, userId, userName} = await requirePermission("bookings", "edit")

    if (!bookingId || !roomId || !guestName) throw new Error("Booking parameters are required")

    try {
        return await markNoShowAction(bookingId, roomId, organizationId, guestName, userId, userName)
    } catch (error) {
        console.error("Error marking booking as no-show:", error)
        throw error
    }
}
