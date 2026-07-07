'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {getNotificationSettings} from "@/lib/dal/notification-settings";
import {Roles} from "@/types/utils";

export const getNotificationSettingsAction = async (role: Roles) => {
    const {organizationId, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")
    return getNotificationSettings(organizationId, userId)
}