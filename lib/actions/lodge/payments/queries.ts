'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {getPaymentAction} from "@/lib/dal/lodge/payments";

export const listPayments = async () => {
    const {organizationId} = await apiAuthentication()
    try {
        return await getPaymentAction(organizationId)
    } catch (error) {
        throw error
    }
}