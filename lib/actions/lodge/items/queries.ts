'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {getItemAction} from "@/lib/dal/lodge/items";
import {Roles} from "@/types/utils";

export const listItems = async (role: Roles) => {
    const {organizationId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    try {
        return await getItemAction(organizationId)
    } catch (error) {
        throw error
    }
};