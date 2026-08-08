'use server'

import {getStaffAction} from "@/lib/dal/staff";
import {requirePermission} from "@/lib/permissions/resolve";
import {Staff} from "@/types/utils";

export const listStaff = async (): Promise<Staff[]> => {
    const {organizationId} = await requirePermission("team", "view")

    try {
        return await getStaffAction(organizationId)
    } catch (error) {
        throw error
    }
}
