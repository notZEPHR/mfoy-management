import { db } from "@/drizzle"
import { notification } from "@/drizzle/schema/notification-schema"
import { userNotification } from "@/drizzle/schema/user-notification-schema"
import { notificationSetting } from "@/drizzle/schema/notification-setting-schema"
import { member } from "@/drizzle/schema/auth-schema"   // confirm this is your members source
import { and, eq, desc } from "drizzle-orm"

type NotificationKey = typeof notification.$inferInsert["type"]
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]
type Db = typeof db

const fanOutNotification = async (
    tx: Tx,
    organizationId: string,
    notificationId: string,
    type: NotificationKey,
    excludeUserId?: string,   // optionally skip the actor who triggered it
) => {
    // 1. all members of the org
    const members = await tx
        .select({ userId: member.userId })
        .from(member)
        .where(eq(member.organizationId, organizationId))

    // 2. users who explicitly DISABLED this type (rows with enabled = false)
    const settings = await tx
        .select({ userId: notificationSetting.userId, enabled: notificationSetting.enabled })
        .from(notificationSetting)
        .where(and(
            eq(notificationSetting.organizationId, organizationId),
            eq(notificationSetting.key, type),
        ))

    const disabled = new Set(
        settings.filter((s) => !s.enabled).map((s) => s.userId)
    )

    // 3. recipients = members who haven't disabled this type (default-on),
    //    optionally excluding the actor
    const recipients = members
        .filter((m) => !disabled.has(m.userId) && m.userId !== excludeUserId)
        .map((m) => ({ userId: m.userId, notificationId }))

    if (recipients.length === 0) return

    // 4. single multi-row insert; ignore dupes via the unique index
    await tx
        .insert(userNotification)
        .values(recipients)
        .onConflictDoNothing({
            target: [userNotification.userId, userNotification.notificationId],
        })
}

export const createNotification = async (
    tx: Tx,
    organizationId: string,
    data: { type: NotificationKey; message: string; href?: string },
    excludeUserId?: string,
)=> {
    const [created] = await tx
        .insert(notification)
        .values({ organizationId, type: data.type, message: data.message, href: data.href })
        .returning({ id: notification.id })

    if (!created) throw new Error("Failed to create notification")

    await fanOutNotification(tx, organizationId, created.id, data.type, excludeUserId)
}

export const createTargetedNotification = async (
    db: Db,
    organizationId: string,
    data: { type: NotificationKey; message: string; href?: string },
    userId: string,
) => {
    const [row] = await db
        .insert(notification)
        .values({ organizationId, type: data.type, message: data.message, href: data.href })
        .returning({ id: notification.id })

    if (!row) throw new Error("Failed to create notification")

    await db.insert(userNotification).values({
        notificationId: row.id,
        userId,
        read: false,
    })

    return row
}

export const getUserNotifications = async (userId: string, organizationId: string) => {
    return db
        .select({
            id: notification.id,
            type: notification.type,
            message: notification.message,
            href: notification.href,
            createdAt: notification.createdAt,
            read: userNotification.read,
            readAt: userNotification.readAt,
            userNotificationId: userNotification.id,
        })
        .from(userNotification)
        .innerJoin(notification, eq(userNotification.notificationId, notification.id))
        .where(
            and(
                eq(userNotification.userId, userId),
                eq(notification.organizationId, organizationId),
            )
        )
        .orderBy(desc(userNotification.createdAt))
}

export const getUnreadCount = async (userId: string, organizationId: string) => {
    const rows = await db
        .select({ count: userNotification.id })
        .from(userNotification)
        .innerJoin(notification, eq(userNotification.notificationId, notification.id))
        .where(
            and(
                eq(userNotification.userId, userId),
                eq(notification.organizationId, organizationId),
                eq(userNotification.read, false),
            )
        )
    return rows.length
}

export const markNotificationRead = async (userNotificationId: string, userId: string) => {
    await db
        .update(userNotification)
        .set({ read: true, readAt: new Date() })
        .where(
            and(
                eq(userNotification.id, userNotificationId),
                eq(userNotification.userId, userId),
            )
        )
}