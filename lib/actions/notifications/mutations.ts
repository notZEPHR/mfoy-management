'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {
    clearNotificationsAction,
    markAllNotificationsReadAction,
    markNotificationReadAction
} from "@/lib/dal/notifications";

export const markNotificationAsRead = async (id: string) => {
    const {userId} = await apiAuthentication()

    try {
        return await markNotificationReadAction(userId, id)
    } catch (error) {
        throw error
    }
}

export const markAllNotificationsAsRead = async () => {
    const {organizationId, userId} = await apiAuthentication()

    try {
        return await markAllNotificationsReadAction(userId, organizationId)
    } catch (error) {
        throw error
    }
}

export const clearNotifications = async () => {
    const {organizationId, userId} = await apiAuthentication()

    try {
        return await clearNotificationsAction(userId, organizationId)
    } catch (error) {
        throw error
    }
}