import {notification} from "@/drizzle/schema/notification-schema";
import {user} from "@/drizzle/schema/auth-schema";
import {boolean, index, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export const userNotification = pgTable(
    "user_notification",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        notificationId: uuid("notification_id")
            .notNull()
            .references(() => notification.id, { onDelete: "cascade" }),
        userId: text("user_id")
            .notNull()
            .references(() => user.id, { onDelete: "cascade" }),
        read: boolean("read").default(false).notNull(),
        readAt: timestamp("read_at"),
        dismissedAt: timestamp("dismissed_at"),
        createdAt: timestamp("created_at").defaultNow().notNull(),
        updatedAt: timestamp("updated_at")
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull()
    },
    (table) => [
        index("userNotification_userId_idx").on(table.userId),
        index("userNotification_notificationId_idx").on(table.notificationId),
        uniqueIndex("userNotification_user_notification_uidx").on(table.userId, table.notificationId),
        index("userNotification_user_read_idx").on(table.userId, table.read),
    ],
)

export const userNotificationRelations = relations(userNotification, ({ one }) => ({
    notification: one(notification, {
        fields: [userNotification.notificationId],
        references: [notification.id],
    }),
    user: one(user, {
        fields: [userNotification.userId],
        references: [user.id],
    }),
}));