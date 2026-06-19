import {index, integer, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import {organization, user} from "@/drizzle/schema/auth-schema";
import {roomStatus, roomType} from "@/drizzle/enums";
import {relations, sql } from "drizzle-orm";
import {booking} from "@/drizzle/schema/booking-schema";
import {maintenanceLog} from "@/drizzle/schema/maintenance-log-schema";

export const room = pgTable(
    "room",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        organizationId: text("organization_id")
            .notNull()
            .references(() => organization.id, { onDelete: "cascade" }),
        number: text("number").notNull(),
        type: roomType("type").notNull(),
        price: integer("price").notNull(),
        status: roomStatus("status").default("available").notNull(),
        createdBy: text("created_by").references(() => user.id, {
            onDelete: "set null",
        }),
        deletedAt: timestamp("deleted_at"),
        createdAt: timestamp("created_at").defaultNow().notNull(),
        updatedAt: timestamp("updated_at")
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [
        index("room_organizationId_idx").on(table.organizationId),
        index("room_org_status_idx").on(table.organizationId, table.status),
        uniqueIndex("room_org_number_uidx").on(table.organizationId, table.number),
        index("room_org_active_idx").on(table.organizationId).where(sql`${table.deletedAt} IS NULL`)
    ],
);

export const roomRelations = relations(room, ({ one, many }) => ({
    organization: one(organization, {
        fields: [room.organizationId],
        references: [organization.id],
    }),
    createdByUser: one(user, {
        fields: [room.createdBy],
        references: [user.id],
    }),
    bookings: many(booking),
    maintenanceLogs: many(maintenanceLog),
}));