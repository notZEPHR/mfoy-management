'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {getSupplierAction} from "@/lib/dal/hardware/suppliers";
import {Roles} from "@/types/utils";

export const listSuppliers = async (role: Roles) => {
    const {organizationId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    try {
        return await getSupplierAction(organizationId)
    } catch (error) {
        console.error("Error fetching suppliers:", error)
        throw error
    }
}