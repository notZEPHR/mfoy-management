'use server'

import {getRoomsAction} from "@/lib/dal/lodge/rooms";
import {requirePermission} from "@/lib/permissions/resolve";

export const listRooms = async () => {
    const {organizationId} = await requirePermission("rooms", "view")

    try {
        return await getRoomsAction(organizationId)
    } catch (error) {
        throw error
    }
}
