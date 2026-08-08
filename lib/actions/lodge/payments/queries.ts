'use server'

import {getPaymentAction} from "@/lib/dal/lodge/payments";
import {requirePermission} from "@/lib/permissions/resolve";

export const listPayments = async (year: number, month: number) => {
    const {organizationId} = await requirePermission("payments", "view")

    try {
        return await getPaymentAction(organizationId, year, month)
    } catch (error) {
        throw error
    }
}
