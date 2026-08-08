'use server'

import {getExpenseAction} from "@/lib/dal/expenses";
import {requirePermission} from "@/lib/permissions/resolve";

export const listExpenses = async (year: number, month: number) => {
    const {organizationId} = await requirePermission("expenses", "view")

    try {
        return await getExpenseAction(organizationId, year, month)
    } catch (error) {
        console.error("Error fetching expenses:", error)
        throw error
    }
};
