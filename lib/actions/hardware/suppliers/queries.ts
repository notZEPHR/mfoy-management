'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {getSupplierAction} from "@/lib/dal/hardware/suppliers";

export const listSuppliers = async () => {
    const {organizationId} = await apiAuthentication()

    try {
        return await getSupplierAction(organizationId)
    } catch (error) {
        console.error("Error fetching suppliers:", error)
        throw error
    }
}