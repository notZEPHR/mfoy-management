'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {getExpenseAction} from "@/lib/dal/expenses";
import {Roles} from "@/types/utils";

export const listExpenses = async (year: number, month: number, role: Roles) => {
    const {organizationId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    try {
        return await getExpenseAction(organizationId, year, month)
    } catch (error) {
        console.error("Error fetching bookings:", error)
        throw error
    }
};