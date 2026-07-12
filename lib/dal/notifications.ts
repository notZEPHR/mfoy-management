import {db} from "@/drizzle";
import {notification} from "@/drizzle/schema/notification-schema";
import {userNotification} from "@/drizzle/schema/user-notification-schema";
import { eq, desc, and, inArray, isNull, ne, or } from "drizzle-orm";

export const getNotifications = async (userId: string, organizationId: string) => {
    return db
        .select({
            id: userNotification.id,
            notificationId: notification.id,
            type: notification.type,
            message: notification.message,
            href: notification.href,
            read: userNotification.read,
            time: userNotification.createdAt,
        })
        .from(userNotification)
        .innerJoin(notification, eq(userNotification.notificationId, notification.id))
        .where(
            and(
                eq(notification.organizationId, organizationId),
                eq(userNotification.userId, userId),
                ne(notification.type, "invitation"),
                isNull(userNotification.dismissedAt),
            )
        )
        .orderBy(desc(notification.createdAt))
        .limit(20)
}

export const getInvitationNotifications = async (userId: string) => {
    return db
        .select({
            id: userNotification.id,
            notificationId: notification.id,
            type: notification.type,
            message: notification.message,
            href: notification.href,
            read: userNotification.read,
            time: userNotification.createdAt,
        })
        .from(userNotification)
        .innerJoin(notification, eq(userNotification.notificationId, notification.id))
        .where(
            and(
                eq(userNotification.userId, userId),
                eq(notification.type, "invitation"),
                isNull(userNotification.dismissedAt),
            )
        )
        .orderBy(desc(notification.createdAt))
        .limit(20)
}

export const markNotificationReadAction = async (userId: string, userNotificationId: string) => {
    await db
        .update(userNotification)
        .set({
            read: true,
            readAt: new Date(),
        })
        .where(
            and(
                eq(userNotification.id, userNotificationId),
                eq(userNotification.userId, userId),
                eq(userNotification.read, false),
            )
        )
}

export const markAllNotificationsReadAction = async (userId: string, organizationId: string) => {
    await db
        .update(userNotification)
        .set({
            read: true,
            readAt: new Date(),
        })
        .where(
            and(
                eq(userNotification.userId, userId),
                eq(userNotification.read, false),
                inArray(
                    userNotification.notificationId,
                    db.select({ id: notification.id })
                        .from(notification)
                        .where(
                            or(
                                eq(notification.organizationId, organizationId),
                                eq(notification.type, "invitation"),
                            ),
                        )
                )
            )
        )
}

export const clearNotificationsAction = async (userId: string, organizationId: string) => {
    await db
        .update(userNotification)
        .set({ dismissedAt: new Date() })
        .where(and(
            eq(userNotification.userId, userId),
            isNull(userNotification.dismissedAt),
            inArray(
                userNotification.notificationId,
                db.select({ id: notification.id })
                    .from(notification)
                    .where(
                        or(
                            eq(notification.organizationId, organizationId),
                            eq(notification.type, "invitation"),
                        ),
                    ),
            ),
        ))
}

export const dismissInvitationNotificationsAction = async (userId: string) => {
    await db
        .update(userNotification)
        .set({ dismissedAt: new Date() })
        .where(
            and(
                eq(userNotification.userId, userId),
                isNull(userNotification.dismissedAt),
                inArray(
                    userNotification.notificationId,
                    db
                        .select({ id: notification.id })
                        .from(notification)
                        .where(eq(notification.type, "invitation")),
                ),
            ),
        )
}