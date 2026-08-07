import {index, jsonb, pgTable, text, timestamp, uuid} from "drizzle-orm/pg-core";
import {organization, user} from "@/drizzle/schema/auth-schema";
import { relations } from "drizzle-orm";
import type {AuditMeta} from "@/lib/audit";

export const recentActivity = pgTable("recent_activity", {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: text('organization_id')
        .notNull()
        .references(() => organization.id, {onDelete: 'cascade'}),
    userId: text('user_id')
        .notNull()
        .references(() => user.id, {onDelete: 'cascade'}),
    userName: text('user_name'),
    type: text('type').notNull(),
    title: text('title').notNull(),
    // Structured before/after diff of the action. Null on rows written before
    // the audit trail existed, and on actions that carry no field-level detail.
    metadata: jsonb('metadata').$type<AuditMeta>(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
},
    (table) => [
        index("recent_activity_org_createdAt_idx").on(table.organizationId, table.createdAt),
        index("recent_activity_org_type_idx").on(table.organizationId, table.type),
        index("recent_activity_org_userId_idx").on(table.organizationId, table.userId),
    ]
)

export const activityRelations = relations(recentActivity, ({ one }) => ({
    organization: one(organization, {
        fields: [recentActivity.organizationId],
        references: [organization.id],
    }),
    user: one(user, {
        fields: [recentActivity.userId],
        references: [user.id],
    }),
}))