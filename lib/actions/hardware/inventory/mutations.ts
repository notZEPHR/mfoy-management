'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {
    addInventoryAction,
    removeInventoryAction,
    restockInventoryAction,
    updateInventoryAction,
    importInventory,
    type ImportInventoryRow,
    type InventoryImportResult,
} from "@/lib/dal/hardware/inventory";
import {inventoryItem} from "@/drizzle/schema/inventory-item-schema";
import {db} from "@/drizzle";
import {productType} from "@/drizzle/schema/product-type-schema";
import {buildAttributesKey} from "@/lib/utils";
import {InventoryImportRowSchema, type InventoryImportRow} from "@/lib/import/inventory-import";
import z from "zod";
import { eq, and } from "drizzle-orm";
import {Roles} from "@/types/utils";

// The client validates before calling, but a Server Function is a public
// endpoint: it must not trust that the payload passed through the form.
const ImportPayloadSchema = z.array(InventoryImportRowSchema).min(1).max(1000);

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
        const attributesKey = buildAttributesKey(defs, data.attributes ?? {}, data.name);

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
    const attributesKey = buildAttributesKey(defs, data.attributes ?? {}, data.name);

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

export const importInventoryRows = async (
    rows: InventoryImportRow[],
    typeId: string,
    recordPurchases: boolean,
    role: Roles,
): Promise<InventoryImportResult> => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    if (!typeId) throw new Error("Select a product type.")

    const parsed = ImportPayloadSchema.safeParse(rows)
    if (!parsed.success) throw new Error("The uploaded data was not in the expected format.")

    const payload: ImportInventoryRow[] = parsed.data.map((row) => ({
        name: row.name,
        attributes: row.attributes,
        units: row.units,
        measurement: row.measurement,
        buyingPrice: row.buyingPrice,
        sellingPrice: row.sellingPrice,
        supplierName: row.supplierName,
    }))

    return importInventory(payload, typeId, organizationId, userId, session.user.name, recordPurchases)
}