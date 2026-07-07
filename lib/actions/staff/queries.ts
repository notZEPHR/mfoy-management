'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {getStaffAction} from "@/lib/dal/staff";
import {Roles, Staff} from "@/types/utils";

export const listStaff = async (role: Roles): Promise<Staff[]> => {
    const {organizationId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")
    try {
        return await getStaffAction(organizationId)
    } catch (error) {
        throw error
    }
}