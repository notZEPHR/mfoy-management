'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {upsertNotificationSetting} from "@/lib/dal/notification-settings";
import {NotificationSettings, Roles} from "@/types/utils";

export const toggleNotificationSetting = async (key: NotificationSettings, enabled: boolean, role: Roles) => {
    const {organizationId, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    return upsertNotificationSetting(organizationId, userId, key, enabled)
}