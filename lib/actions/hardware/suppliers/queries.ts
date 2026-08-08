'use server'

import {getSupplierAction} from "@/lib/dal/hardware/suppliers";
import {requirePermission} from "@/lib/permissions/resolve";

export const listSuppliers = async () => {
    const {organizationId} = await requirePermission("suppliers", "view")

    try {
        return await getSupplierAction(organizationId)
    } catch (error) {
        console.error("Error fetching suppliers:", error)
        throw error
    }
}
