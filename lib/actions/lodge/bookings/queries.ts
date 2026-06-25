'use server'

import {getBookingAction} from "@/lib/dal/lodge/bookings";
import {apiAuthentication} from "@/lib/server/api-authentication";

export const listBookings = async () => {
    const {organizationId} = await apiAuthentication()
    try {
        return await getBookingAction(organizationId)
    } catch (error) {
        console.error("Error fetching bookings:", error)
        throw error
    }
};