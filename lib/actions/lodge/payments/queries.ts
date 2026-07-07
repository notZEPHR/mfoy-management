'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {getPaymentAction} from "@/lib/dal/lodge/payments";
import {Roles} from "@/types/utils";

export const listPayments = async (year: number, month: number, role: Roles) => {
    const {organizationId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    try {
        return await getPaymentAction(organizationId,year, month)
    } catch (error) {
        throw error
    }
}