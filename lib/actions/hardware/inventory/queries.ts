'use server'

import {getInventoryAction} from "@/lib/dal/hardware/inventory";
import {requirePermission} from "@/lib/permissions/resolve";

export const listInventory = async () => {
    const {organizationId} = await requirePermission("inventory", "view")

    try {
        return await getInventoryAction(organizationId)
    } catch (error) {
        throw error
    }
}
