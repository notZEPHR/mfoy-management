import {room} from "@/drizzle/schema/room-schema";
import {index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import {organization, user} from "@/drizzle/schema/auth-schema";
import {maintenanceType} from "@/drizzle/enums";
import {relations, sql } from "drizzle-orm";

export const maintenanceLog = pgTable(
    "maintenance_log",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        roomId: uuid("room_id")
            .notNull()
            .references(() => room.id, { onDelete: "cascade" }),
        organizationId: text("organization_id")
            .notNull()
            .references(() => organization.id, { onDelete: "cascade" }),
        type: maintenanceType("type").notNull(),
        note: text("note"),
        deletedAt: timestamp("deleted_at"),
        resolvedAt: timestamp("resolved_at"),
        createdBy: text("created_by").references(() => user.id, {
            onDelete: "set null",
        }),
        createdAt: timestamp("created_at").defaultNow().notNull(),
        updatedAt: timestamp("updated_at").defaultNow().$onUpdate(() => new Date()).notNull(),
    },
    (table) => [
        index("maintenanceLog_roomId_idx").on(table.roomId),
        index("maintenanceLog_organizationId_idx").on(table.organizationId),
        index("maintenanceLog_org_notDeleted_idx").on(table.organizationId).where(sql`${table.deletedAt} IS NULL`),
        index("maintenanceLog_room_unresolved_idx").on(table.roomId).where(sql`${table.resolvedAt} IS NULL`),
    ],
);

export const maintenanceLogRelations = relations(
    maintenanceLog,
    ({ one }) => ({
        room: one(room, {
            fields: [maintenanceLog.roomId],
            references: [room.id],
        }),
        organization: one(organization, {
            fields: [maintenanceLog.organizationId],
            references: [organization.id],
        }),
        createdByUser: one(user, {
            fields: [maintenanceLog.createdBy],
            references: [user.id],
        }),
    }),
);