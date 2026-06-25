import { db } from "@/drizzle"
import { notificationSetting } from "@/drizzle/schema/notification-setting-schema"
import { and, eq } from "drizzle-orm"

export const getNotificationSettings = async (organizationId: string, userId: string) => {
    return db
        .select({ key: notificationSetting.key, enabled: notificationSetting.enabled })
        .from(notificationSetting)
        .where(
            and (
                eq(notificationSetting.organizationId, organizationId),
                eq(notificationSetting.userId, userId),
            )
        )
}

export const upsertNotificationSetting = async (
    organizationId: string,
    userId: string,
    key: typeof notificationSetting.$inferInsert["key"],
    enabled: boolean,
) => {
    const [row] = await db
        .insert(notificationSetting)
        .values({ organizationId, userId, key, enabled })
        .onConflictDoUpdate({
            target: [notificationSetting.userId, notificationSetting.organizationId, notificationSetting.key],
            set: { enabled },
        })
        .returning({ key: notificationSetting.key, enabled: notificationSetting.enabled })

    return row
}