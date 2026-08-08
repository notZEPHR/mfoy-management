'use server'

import {getItemAction} from "@/lib/dal/lodge/items";
import {requirePermission} from "@/lib/permissions/resolve";

export const listItems = async () => {
    const {organizationId} = await requirePermission("items", "view")

    try {
        return await getItemAction(organizationId)
    } catch (error) {
        throw error
    }
};
