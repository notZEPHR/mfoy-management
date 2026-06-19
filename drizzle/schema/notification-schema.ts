import {organization} from "@/drizzle/schema/auth-schema";
import {index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import {notificationType} from "@/drizzle/enums";
import { relations } from "drizzle-orm";
import {userNotification} from "@/drizzle/schema/user-notification-schema";

export const notification = pgTable(
    "notification",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        organizationId: text("organization_id")
            .notNull()
            .references(() => organization.id, { onDelete: "cascade" }),
        type: notificationType("type").notNull(),
        message: text("message").notNull(),
        href: text("href"),
        createdAt: timestamp("created_at").defaultNow().notNull(),
    },
    (table) => [
        index("notification_organizationId_idx").on(table.organizationId),
        index("notification_org_createdAt_idx").on(table.organizationId, table.createdAt),
    ],
)


export const notificationRelations = relations(notification, ({ one, many }) => ({
    organization: one(organization, {
        fields: [notification.organizationId],
        references: [organization.id],
    }),
    recipients: many(userNotification),
}));