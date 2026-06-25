'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {getStaffAction} from "@/lib/dal/staff";
import {Staff} from "@/types/utils";

export const listStaff = async (): Promise<Staff[]> => {
    const {organizationId} = await apiAuthentication()
    try {
        return await getStaffAction(organizationId)
    } catch (error) {
        throw error
    }
}