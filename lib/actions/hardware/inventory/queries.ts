'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {getInventoryAction} from "@/lib/dal/hardware/inventory";

export const listInventory = async () => {
    const {organizationId} = await apiAuthentication()

    try {
        return await getInventoryAction(organizationId)
    } catch (error) {
        throw error
    }
}

