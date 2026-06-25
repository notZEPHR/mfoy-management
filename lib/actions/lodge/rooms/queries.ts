'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {getRoomsAction} from "@/lib/dal/lodge/rooms";

export const listRooms = async () => {
    const {organizationId} = await apiAuthentication()
    try {
        return await getRoomsAction(organizationId)
    } catch (error) {
        throw error
    }
}