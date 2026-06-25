'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {createSupplier, deleteSupplierAction, updateSupplierAction} from "@/lib/dal/hardware/suppliers";
import {supplier} from "@/drizzle/schema/supplier-schema";

type MutateSupplier = typeof supplier.$inferInsert;

export const addSupplier = async (data: Omit<MutateSupplier, "id" | "organizationId">) => {
    const {organizationId, session, userId} = await apiAuthentication()
    const userName = session.user.name

    try {
        return await createSupplier(data, organizationId, userId, userName)
    } catch (error) {
        console.error("Error adding supplier:", error)
        throw error
    }
}

export const updateSupplier = async (data: Omit<MutateSupplier, "organizationId">) => {
    const {organizationId, session, userId} = await apiAuthentication()
    const userName = session.user.name

    if (!data.id) throw new Error("Supplier ID is required")

    const {id, ...rest} = data
    const payload = {...rest}

    try {
        return await updateSupplierAction(id, organizationId, payload, userId, userName)
    } catch (error) {
        console.error("Error updating supplier:", error)
        throw error
    }
}

export const removeSupplier = async (supplierId: string) => {
    const {organizationId, session, userId} = await apiAuthentication()
    const userName = session.user.name

    try {
        return await deleteSupplierAction(supplierId, organizationId, userId, userName)
    } catch (error) {
        console.error("Error removing supplier:", error)
        throw error
    }
}