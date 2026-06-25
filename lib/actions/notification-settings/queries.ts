'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {getNotificationSettings} from "@/lib/dal/notification-settings";

export const getNotificationSettingsAction = async () => {
    const { organizationId, userId } = await apiAuthentication()
    return getNotificationSettings(organizationId, userId)
}