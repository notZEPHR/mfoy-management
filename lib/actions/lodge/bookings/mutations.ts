'use server'

import {
    cancelBookingAction,
    checkInAction,
    checkOutAction,
    createBookingAction,
    updateBookingAction
} from "@/lib/dal/lodge/bookings";
import {apiAuthentication} from "@/lib/server/api-authentication";
import {BookingValues} from "@/app/(root)/(lodge)/bookings/_components/booking-form";
import {Roles} from "@/types/utils";

export const addBooking = async (data: BookingValues, role: Roles) => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const userName = session.user.name

    const payload = {...data, checkIn: new Date(data.checkIn), checkOut: new Date(data.checkOut)}

    try {
        await createBookingAction(payload, organizationId, userId, userName)
    } catch (error) {
        console.error("Error creating booking:", error)
        throw error
    }
};

export const updateBooking = async (data: BookingValues, role: Roles) => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const userName = session.user.name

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

export const checkIn = async (role: Roles, bookingId?: string, roomId?: string, guestName?: string) => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const userName = session.user.name

    if (!bookingId || !roomId || !guestName) throw new Error("Booking parameters are required")

    try {
        return await checkInAction(bookingId, roomId, organizationId, guestName, userId, userName)
    } catch (error) {
        console.error("Error checking in guest:", error)
        throw error
    }
}

export const checkOut = async (role: Roles, bookingId?: string, roomId?: string, guestName?: string) => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const userName = session.user.name

    if (!bookingId || !roomId || !guestName) throw new Error("Booking parameters are required")

    try {
        return await checkOutAction(bookingId, roomId, organizationId, guestName, userId, userName)
    } catch (error) {
        console.error("Error checking out guest:", error)
        throw error
    }
}

export const cancelBooking = async (role: Roles, bookingId?: string, roomId?: string, guestName?: string) => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const userName = session.user.name

    if (!bookingId || !roomId || !guestName) throw new Error("Booking parameters are required")

    try {
        return await cancelBookingAction(bookingId, roomId, organizationId, guestName, userId, userName)
    } catch (error) {
        console.error("Error cancelling reservation:", error)
        throw error
    }
}