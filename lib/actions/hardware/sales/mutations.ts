'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {addSalesAction, updateSalesAction} from "@/lib/dal/hardware/sales";
import {SalesValues} from "@/app/(root)/(hardware)/sales/_components/sales-form";
import {Roles, SaleResult} from "@/types/utils";


export const addSale = async (data: SalesValues, role: Roles): Promise<SaleResult> => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const userName = session.user.name

    const {date, product: inventoryItemId, total, ...rest} = data
    const payload = {date: new Date(date), inventoryItemId, total: total ?? 0, ...rest }

    return addSalesAction(payload, organizationId, userId, userName)
}

export const updateSale = async (data: SalesValues, role: Roles): Promise<SaleResult> => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const userName = session.user.name

    if (!data.id) throw new Error("Sale ID is required")

    const {id, date, product: inventoryItemId, total, ...rest} = data
    const payload = {date: new Date(date), inventoryItemId, total: total ?? 0, ...rest }

    return updateSalesAction(id, organizationId, payload, userId, userName)
}