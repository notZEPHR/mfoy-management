'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {addItemAction, deleteItemAction, markLodgeItemReplaced, restockLodgeItemAction, updateItemAction, importLodgeItems, type ImportLodgeItemRow, type LodgeItemImportResult} from "@/lib/dal/lodge/items";
import {LodgeItemValues} from "@/app/(root)/(lodge)/items/_components/lodge-item-form";
import {LodgeRestockValues} from "@/app/(root)/(lodge)/items/_components/lodge-restock-form";
import {LodgeItemImportRowSchema, type LodgeItemImportRow} from "@/lib/import/lodge-item-import";
import {resolveLastReplaced} from "@/lib/utils";
import z from "zod";
import {Roles} from "@/types/utils";

// The client validates before calling, but a Server Function is a public
// endpoint: it must not trust that the payload passed through the form.
const ImportPayloadSchema = z.array(LodgeItemImportRowSchema).min(1).max(1000);

export const addItem = async (data: LodgeItemValues, role: Roles) => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const userName = session.user.name

    const {lastReplacedAt, ...rest} = data
    const payload = {...rest, lastReplacedAt: resolveLastReplaced(rest.replaceEveryDays, lastReplacedAt)}

    try {
        return addItemAction(payload, organizationId, userId, userName)
    } catch (error) {
        throw error
    }
};

export const updateItem = async (data: LodgeItemValues, role: Roles) => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const userName = session.user.name

    if (!data.id) throw new Error("Item ID is required")
    const {id, lastReplacedAt, ...updatedData} = data
    const payload = {...updatedData, lastReplacedAt: resolveLastReplaced(updatedData.replaceEveryDays, lastReplacedAt)}

    try {
        return updateItemAction(id, organizationId, payload, userId, userName)
    } catch (error) {
        throw error
    }
};

export const deleteItem = async (itemId: string, role: Roles) => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const userName = session.user.name

    try {
        return deleteItemAction(itemId, organizationId, userId, userName)
    } catch (error) {
        throw error
    }
};

export const importItemRows = async (rows: LodgeItemImportRow[], role: Roles): Promise<LodgeItemImportResult> => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const parsed = ImportPayloadSchema.safeParse(rows)
    if (!parsed.success) throw new Error("The uploaded data was not in the expected format.")

    const payload: ImportLodgeItemRow[] = parsed.data.map((row) => ({
        name: row.name,
        units: row.units,
        reorderThreshold: row.reorderThreshold,
        perCheckInUnits: row.perCheckInUnits,
        replaceEveryDays: row.replaceEveryDays,
        lastReplacedAt: row.lastReplacedAt,
    }))

    return importLodgeItems(payload, organizationId, userId, session.user.name)
};

export const restockItem = async (data: LodgeRestockValues, role: Roles) => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const userName = session.user.name

    try {
        return await restockLodgeItemAction(data, organizationId, userId, userName)
    } catch (error) {
        throw error
    }
};

export const markReplaced = async (itemId: string, role: Roles) => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const userName = session.user.name

    try {
        return markLodgeItemReplaced(itemId, organizationId, userId, userName)
    } catch (error) {
        throw error
    }
}