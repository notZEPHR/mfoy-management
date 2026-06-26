'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {
    addInventoryAction,
    removeInventoryAction,
    restockInventoryAction,
    updateInventoryAction
} from "@/lib/dal/hardware/inventory";
import {inventoryItem} from "@/drizzle/schema/inventory-item-schema";

type MutateInventory = typeof inventoryItem.$inferInsert;

export const addInventory = async (data: Omit<MutateInventory, "id" | "organizationId">) => {
    const {organizationId, session, userId} = await apiAuthentication()
    const userName = session.user.name

    try {
        return await addInventoryAction(data, organizationId, userId, userName)
    } catch (error: any) {
        if (error?.code === "23505") {
            throw new Error("SKU already exists in inventory")
        }
        throw error
    }
}

export const updateInventory = async (data: Omit<MutateInventory, "organizationId">) => {
    const {organizationId, session, userId} = await apiAuthentication()
    const userName = session.user.name

    if (!data.id) throw new Error("Inventory ID is required")

    const {id, ...rest} = data
    const payload = {...rest}

    try {
        return await updateInventoryAction(id, organizationId, payload, userId, userName)
    } catch (error) {
        throw error
    }
}

export const restockInventory = async (data: { inventoryItemId: string; quantity: number; date: string }) => {
    const {organizationId, session, userId} = await apiAuthentication()
    const userName = session.user.name

    try {
        return await restockInventoryAction(data, organizationId, userId, userName)
    } catch (error) {
        throw error
    }
}

export const removeInventory = async (inventoryId: string) => {
    const {organizationId, session, userId} = await apiAuthentication()
    const userName = session.user.name

    try {
        return await removeInventoryAction(inventoryId, organizationId, userId, userName)
    } catch (error) {
        throw error
    }
}