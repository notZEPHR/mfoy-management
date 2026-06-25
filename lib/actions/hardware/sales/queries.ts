'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {getSalesAction} from "@/lib/dal/hardware/sales";

export const listSales = async () => {
    const {organizationId} = await apiAuthentication()

    try {
        return await getSalesAction(organizationId)
    } catch (error) {
        throw error
    }
}