'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {getInventoryAction} from "@/lib/dal/hardware/inventory";
import {Roles} from "@/types/utils";

export const listInventory = async (role: Roles) => {
    const {organizationId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    try {
        return await getInventoryAction(organizationId)
    } catch (error) {
        throw error
    }
}

