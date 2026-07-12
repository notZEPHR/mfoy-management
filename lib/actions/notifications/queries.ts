'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {getInvitationNotifications, getNotifications} from "@/lib/dal/notifications";
import {Notification} from "@/types/utils";

export const listNotifications = async (): Promise<Notification[]> => {
    const {organizationId, userId} = await apiAuthentication()

    try {
        const [orgNotifications, invitationNotifications] = await Promise.all([
            getNotifications(userId, organizationId),
            getInvitationNotifications(userId)
        ])

        return [...orgNotifications, ...invitationNotifications].sort(
            (a, b) => b.time.getTime() - a.time.getTime(),
        )
    } catch (error) {
        throw error
    }
}