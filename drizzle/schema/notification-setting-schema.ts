import {organization, user} from "@/drizzle/schema/auth-schema";
import {boolean, index, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import {notificationType} from "@/drizzle/enums";
import { relations } from "drizzle-orm";

export const notificationSetting = pgTable(
    "notification_setting",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        organizationId: text("organization_id")
            .notNull()
            .references(() => organization.id, { onDelete: "cascade" }),
        userId: text("user_id")
            .notNull()
            .references(() => user.id, { onDelete: "cascade" }),
        key: notificationType("key").notNull(),
        enabled: boolean("enabled").default(true).notNull(),
        createdAt: timestamp("created_at").defaultNow().notNull(),
        updatedAt: timestamp("updated_at")
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [
        uniqueIndex("notificationSetting_user_org_key_uidx").on(table.organizationId, table.userId, table.key),
        index("notificationSetting_organizationId_user_idx").on(table.organizationId, table.userId),
    ],
);

export const notificationSettingRelations = relations(
    notificationSetting,
    ({ one }) => ({
        organization: one(organization, {
            fields: [notificationSetting.organizationId],
            references: [organization.id],
        }),
    }),
);