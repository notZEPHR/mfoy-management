'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {addItemAction, deleteItemAction, markLodgeItemReplaced, restockLodgeItemAction, updateItemAction} from "@/lib/dal/lodge/items";
import {LodgeItemValues} from "@/app/(root)/(lodge)/items/_components/lodge-item-form";
import {LodgeRestockValues} from "@/app/(root)/(lodge)/items/_components/lodge-restock-form";
import {Roles} from "@/types/utils";

export const addItem = async (data: LodgeItemValues, role: Roles) => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const userName = session.user.name

    const {lastReplacedAt, ...rest} = data
    const payload = {lastReplacedAt: lastReplacedAt ? new Date(lastReplacedAt) : null, ...rest }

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
    const payload = {lastReplacedAt: lastReplacedAt ? new Date(lastReplacedAt) : null, ...updatedData }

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