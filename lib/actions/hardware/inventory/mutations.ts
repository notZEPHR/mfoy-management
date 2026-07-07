'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {
    addInventoryAction,
    removeInventoryAction,
    restockInventoryAction,
    updateInventoryAction
} from "@/lib/dal/hardware/inventory";
import {inventoryItem} from "@/drizzle/schema/inventory-item-schema";
import {db} from "@/drizzle";
import {productType} from "@/drizzle/schema/product-type-schema";
import {buildAttributesKey} from "@/lib/utils";
import { eq, and } from "drizzle-orm";
import {Roles} from "@/types/utils";

type MutateInventory = typeof inventoryItem.$inferInsert;

export const addInventory = async (data: Omit<MutateInventory, "id" | "organizationId">, role: Roles) => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const userName = session.user.name

    if (!data.typeId) {
        throw new Error("Select a product type.");
    }

    try {
        const [type] = await db
            .select({ id: productType.id, category: productType.category, attributes: productType.attributes })
            .from(productType)
            .where(and(
                eq(productType.id, data.typeId),
                eq(productType.organizationId, organizationId),
            ));
        if (!type) throw new Error("Selected product type no longer exists.");

        const defs = type.attributes;
        const attributesKey = buildAttributesKey(defs, data.attributes ?? {});

        return await addInventoryAction(data, organizationId, attributesKey, userId, userName)
    } catch (error: any) {
        if (error?.code === "23505") {
            throw new Error("SKU already exists in inventory")
        }
        throw error
    }
}

export const updateInventory = async (data: Omit<MutateInventory, "organizationId">, role: Roles) => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const userName = session.user.name

    if (!data.id) throw new Error("Inventory ID is required")

    if (!data.typeId) {
        throw new Error("Select a product type.");
    }

    const [type] = await db
        .select({ id: productType.id, category: productType.category, attributes: productType.attributes })
        .from(productType)
        .where(and(
            eq(productType.id, data.typeId),
            eq(productType.organizationId, organizationId),
        ));
    if (!type) throw new Error("Selected product type no longer exists.");

    const defs = type.attributes;
    const attributesKey = buildAttributesKey(defs, data.attributes ?? {});

    const {id, ...rest} = data
    const payload = {...rest}

    try {
        return await updateInventoryAction(id, organizationId, payload, attributesKey, userId, userName)
    } catch (error) {
        throw error
    }
}

export const restockInventory = async (data: { inventoryItemId: string, quantity: number; date: string, supplierId?: string | null }, role: Roles) => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const userName = session.user.name

    try {
        return await restockInventoryAction(data, organizationId, userId, userName)
    } catch (error) {
        throw error
    }
}

export const removeInventory = async (inventoryId: string, role: Roles) => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const userName = session.user.name

    try {
        return await removeInventoryAction(inventoryId, organizationId, userId, userName)
    } catch (error) {
        throw error
    }
}