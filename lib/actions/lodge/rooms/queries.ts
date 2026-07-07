'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {getRoomsAction} from "@/lib/dal/lodge/rooms";
import {Roles} from "@/types/utils";

export const listRooms = async (role: Roles) => {
    const {organizationId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    try {
        return await getRoomsAction(organizationId)
    } catch (error) {
        throw error
    }
}