'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {getExpenseAction} from "@/lib/dal/expenses";

export const listExpenses = async () => {
    const {organizationId} = await apiAuthentication()
    try {
        return await getExpenseAction(organizationId)
    } catch (error) {
        console.error("Error fetching bookings:", error)
        throw error
    }
};