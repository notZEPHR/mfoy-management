'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {getSalesAction} from "@/lib/dal/hardware/sales";
import {Roles} from "@/types/utils";

export const listSales = async (year: number, month: number, role: Roles) => {
    const {organizationId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    try {
        return await getSalesAction(organizationId, year, month)
    } catch (error) {
        throw error
    }
}