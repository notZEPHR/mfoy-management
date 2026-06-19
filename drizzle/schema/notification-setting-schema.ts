import {organization} from "@/drizzle/schema/auth-schema";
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
        key: notificationType("key").notNull(),
        enabled: boolean("enabled").default(true).notNull(),
        createdAt: timestamp("created_at").defaultNow().notNull(),
        updatedAt: timestamp("updated_at")
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [
        uniqueIndex("notificationSetting_org_key_uidx").on(table.organizationId, table.key),
        index("notificationSetting_organizationId_idx").on(table.organizationId),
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