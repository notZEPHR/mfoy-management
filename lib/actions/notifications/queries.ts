'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {getNotifications} from "@/lib/dal/notifications";
import {Notification} from "@/types/utils";

export const listNotifications = async (): Promise<Notification[]> => {
    const {organizationId, userId} = await apiAuthentication()

    try {
        return await getNotifications(userId, organizationId)
    } catch (error) {
        throw error
    }
}