'use server'

import {getBookingAction} from "@/lib/dal/lodge/bookings";
import {apiAuthentication} from "@/lib/server/api-authentication";
import {Roles} from "@/types/utils";

export const listBookings = async (year: number, month: number, role: Roles) => {
    const {organizationId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const now = new Date();

    const safeYear = Number.isInteger(year) && year! > 2000 ? year! : now.getFullYear();
    const safeMonth = Number.isInteger(month) && month! >= 1 && month! <= 12 ? month! : now.getMonth() + 1;
    try {
        return await getBookingAction(organizationId, safeYear, safeMonth)
    } catch (error) {
        console.error("Error fetching bookings:", error)
        throw error
    }
};