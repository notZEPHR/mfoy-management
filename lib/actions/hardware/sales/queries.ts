'use server'

import {getSalesAction} from "@/lib/dal/hardware/sales";
import {requirePermission} from "@/lib/permissions/resolve";

export const listSales = async (year: number, month: number) => {
    const {organizationId} = await requirePermission("sales", "view")

    try {
        return await getSalesAction(organizationId, year, month)
    } catch (error) {
        throw error
    }
}
