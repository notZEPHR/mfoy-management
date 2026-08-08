'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {upsertNotificationSetting} from "@/lib/dal/notification-settings";
import {NotificationSettings} from "@/types/utils";

// A member's notification preferences are their own (per user + org), so these
// need only an authenticated session — no resource permission.

export const toggleNotificationSetting = async (key: NotificationSettings, enabled: boolean) => {
    const {organizationId, userId} = await apiAuthentication()

    return upsertNotificationSetting(organizationId, userId, key, enabled)
}
