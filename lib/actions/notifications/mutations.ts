'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {
    clearNotificationsAction, dismissInvitationNotificationsAction,
    markAllNotificationsReadAction,
    markNotificationReadAction
} from "@/lib/dal/notifications";
import {Roles} from "@/types/utils";

export const markNotificationAsRead = async (id: string, role: Roles) => {
    const {userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")


    try {
        return await markNotificationReadAction(userId, id)
    } catch (error) {
        throw error
    }
}

export const markAllNotificationsAsRead = async (role: Roles) => {
    const {organizationId, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")


    try {
        return await markAllNotificationsReadAction(userId, organizationId)
    } catch (error) {
        throw error
    }
}

export const clearNotifications = async (role: Roles) => {
    const {organizationId, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")


    try {
        return await clearNotificationsAction(userId, organizationId)
    } catch (error) {
        throw error
    }
}

export const dismissInvitationNotifications = async (role: Roles) => {
    const {userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")


    try {
        return await dismissInvitationNotificationsAction(userId)
    } catch (error) {
        throw error
    }
}