'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {upsertNotificationSetting} from "@/lib/dal/notification-settings";
import {NotificationSettings} from "@/types/utils";

export const toggleNotificationSetting = async (key: NotificationSettings, enabled: boolean) => {
    const { organizationId, userId } = await apiAuthentication()
    return upsertNotificationSetting(organizationId, userId, key, enabled)
}