import {room} from "@/drizzle/schema/room-schema";
import {db} from "@/drizzle";
import {eq, isNull, and, gte} from "drizzle-orm";
import {recentActivity} from "@/drizzle/schema/recent-activity-schema";
import {booking} from "@/drizzle/schema/booking-schema";
import {maintenanceLog} from "@/drizzle/schema/maintenance-log-schema";
import {user} from "@/drizzle/schema/auth-schema";
import {Room} from "@/types/utils";
import {createNotification} from "@/lib/dal/user-notifications";
import {buildChanges, snapshot} from "@/lib/audit";

type QueryRoom = Room;
type MutateRoom = typeof room.$inferInsert;
type Maintenance = typeof maintenanceLog.$inferInsert;
type NewActivity = typeof recentActivity.$inferInsert;

const ROOM_FIELDS = ["number", "type", "price", "status"] as const

export const createRoomAction = async (data: Omit<MutateRoom, "organizationId" | "createdBy" | "status">, organizationId: string, userId: string, userName: string) => {
    return await db.transaction(async (tx) => {

       const [roomRow] = await tx
            .insert(room)
            .values({...data, organizationId, status: "available", createdBy: userId})
            .returning({ id: room.id })

       const newActivity: NewActivity = {
           organizationId,
           userId,
           userName,
           type: "roomCreated",
           title: `Created Room ${data.number}`,
           metadata: {
               entity: "room",
               entityId: roomRow?.id,
               action: "create",
               label: `Room ${data.number}`,
               after: snapshot({ ...data, status: "available" } as Record<string, unknown>, [...ROOM_FIELDS]),
           },
       }
        await tx
            .insert(recentActivity)
            .values(newActivity)

        await createNotification(tx, organizationId, {
            type: "rooms",
            message: `Room ${data.number} created by ${userName}`,
            href: "/rooms",
        }, userId)
    })
};

export const getRoomsAction = async (organizationId: string): Promise<QueryRoom[]> => {
    const rows = await db
        .select({
            room: room,
            guestName: booking.guestName,
            checkIn: booking.checkIn,
            checkOut: booking.checkOut,
            maintenanceLog: maintenanceLog,
            maintenanceLoggedBy: user.name
        })
        .from(room)
        .leftJoin(
            booking,
            and(
                eq(booking.roomId, room.id),
                eq(booking.status, "checked-in"),
                isNull(booking.deletedAt)
            )
        )
        .leftJoin(
            maintenanceLog,
            and(
                eq(maintenanceLog.roomId, room.id),
                isNull(maintenanceLog.resolvedAt),
                isNull(maintenanceLog.deletedAt)
            )
        )
        .leftJoin(user, eq(user.id, maintenanceLog.createdBy))
        .where(
            and(
                eq(room.organizationId, organizationId),
                isNull(room.deletedAt)
            )
        )

    const upcomingReservations = await db
        .select({
            roomId: booking.roomId,
            guestName: booking.guestName,
            checkIn: booking.checkIn,
            checkOut: booking.checkOut
        })
        .from(booking)
        .where(
            and(
                eq(booking.organizationId, organizationId),
                eq(booking.status, "reserved"),
                isNull(booking.deletedAt),
                gte(booking.checkOut, new Date())
            )
        )
        .orderBy(booking.checkIn)

    return rows.map((r) => ({
        ...r.room,
        currentBooking: r.guestName
            ? {
                guestName: r.guestName,
                checkIn: r.checkIn,
                checkOut: r.checkOut,
            }
            : null,
        currentMaintenance: r.maintenanceLog
            ? {...r.maintenanceLog, loggedBy: r.maintenanceLoggedBy}
            : null,
        upcomingReservations: upcomingReservations.filter((b) => b.roomId === r.room.id)
    }))
}

export const updateRoomAction = async (roomId: string, organizationId: string, data: Omit<MutateRoom, "id" | "organizationId">, userId: string, userName: string) => {
    await db.transaction(async (tx) => {
        const [current] = await tx
            .select()
            .from(room)
            .where(
                and(
                    eq(room.id, roomId),
                    eq(room.organizationId, organizationId)
                )
            )
            .for("update")

        if (!current) {
            throw new Error("Room not found")
        }

        const leavingMaintenance =
            current.status === "maintenance" &&
            data.status !== undefined &&
            data.status !== "maintenance"

        if (leavingMaintenance) {
            const [openLog] = await tx
                .select()
                .from(maintenanceLog)
                .where(
                    and(
                        eq(maintenanceLog.roomId, roomId),
                        isNull(maintenanceLog.resolvedAt)
                    )
                )

            if (openLog) {
                throw new Error(
                    "Resolve the active maintenance log before changing this room's status."
                )
            }
        }

        await tx
            .update(room)
            .set(data)
            .where(
                and(
                    eq(room.id, roomId),
                    eq(room.organizationId, organizationId)
                )
            )

        const newActivity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "roomUpdated",
            title: `Updated Room ${data.number}`,
            metadata: {
                entity: "room",
                entityId: roomId,
                action: "update",
                label: `Room ${data.number}`,
                changes: buildChanges(current as Record<string, unknown>, data as Record<string, unknown>, [...ROOM_FIELDS]),
            },
        }
        await tx
            .insert(recentActivity)
            .values(newActivity)

        await createNotification(tx, organizationId, {
            type: "rooms",
            message: `Room ${data.number} updated by ${userName}`,
            href: "/rooms",
        }, userId)
    })
}

export const maintenanceAction = async (organizationId: string, data: Omit<Maintenance, "id" | "organizationId" | "createdBy"> , userId: string, userName: string) => {
    await db.transaction(async (tx) => {
        await tx
            .insert(maintenanceLog)
            .values({...data, organizationId, createdBy: userId })

        const [updatedRoom] = await tx
            .update(room)
            .set({status: "maintenance"})
            .where(
                and(
                    eq(room.id, data.roomId),
                    eq(room.organizationId, organizationId)
                )
            )
            .returning({ roomNumber: room.number })

        if (!updatedRoom) throw new Error("Room not found")

        const newActivity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "maintenanceCreated",
            title: `Marked Room ${updatedRoom.roomNumber} for maintenance`,
            metadata: {
                entity: "maintenance",
                entityId: data.roomId,
                action: "status",
                label: `Room ${updatedRoom.roomNumber}`,
                after: snapshot(data as Record<string, unknown>, ["type", "note"]),
            },
        }
        await tx
            .insert(recentActivity)
            .values(newActivity)

        await createNotification(tx, organizationId, {
            type: "maintenance",
            message: `Room ${updatedRoom.roomNumber} marked for maintenance by ${userName}`,
            href: "/rooms",
        }, userId)
    })
}

export const resolveMaintenanceAction = async (roomId: string, organizationId: string, maintenanceLogId: string, userId: string, userName: string) => {
    await db.transaction(async (tx) => {
        await tx
            .update(maintenanceLog)
            .set({ resolvedAt: new Date() })
            .where(
                and(
                    eq(maintenanceLog.organizationId, organizationId),
                    eq(maintenanceLog.id, maintenanceLogId),
                )
            )

        const [updatedRoom] = await tx
            .update(room)
            .set({ status: "available" })
            .where(
                and(
                    eq(room.organizationId, organizationId),
                    eq(room.id, roomId),
                )
            )
            .returning({ number: room.number })

        if (!updatedRoom) throw new Error("Room not found")

        const newActivity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "maintenanceResolved",
            title: `Resolved maintenance for Room ${updatedRoom.number}`,
            metadata: {
                entity: "maintenance",
                entityId: roomId,
                action: "status",
                label: `Room ${updatedRoom.number}`,
            },
        }
        await tx
            .insert(recentActivity)
            .values(newActivity)

        await createNotification(tx, organizationId, {
            type: "maintenance",
            message: `Room ${updatedRoom.number} maintenance resolved by ${userName}`,
            href: "/rooms",
        }, userId)
    })
}

export const deleteRoomAction = async (roomId: string, organizationId: string, userId: string, userName: string) => {
    return await db.transaction(async (tx) => {

        const [roomRow] = await tx
            .update(room)
            .set({ deletedAt: new Date()})
            .where(
                and(
                    eq(room.organizationId, organizationId),
                    eq(room.id, roomId),
                    isNull(room.deletedAt)
                )
            )
            .returning()

        if (!roomRow) throw new Error("Failed to delete room")

        const newActivity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "roomDeleted",
            title: `Deleted Room ${roomRow.number}`,
            metadata: {
                entity: "room",
                entityId: roomId,
                action: "delete",
                label: `Room ${roomRow.number}`,
                before: snapshot(roomRow as Record<string, unknown>, [...ROOM_FIELDS]),
            },
        }
        await tx
            .insert(recentActivity)
            .values(newActivity)

        await createNotification(tx, organizationId, {
            type: "rooms",
            message: `Room ${roomRow.number} deleted by ${userName}`,
            href: "/rooms",
        }, userId)
    })
};