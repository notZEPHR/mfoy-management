'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {
    createRoomAction,
    deleteRoomAction,
    maintenanceAction,
    resolveMaintenanceAction,
    updateRoomAction
} from "@/lib/dal/lodge/rooms";
import {room} from "@/drizzle/schema/room-schema";
import {maintenanceLog} from "@/drizzle/schema/maintenance-log-schema";
import {Roles} from "@/types/utils";

type MutateRoom = typeof room.$inferInsert;
type SetMaintenance = typeof maintenanceLog.$inferInsert;

export const addRoom = async (data: Omit<MutateRoom, "organizationId">, role: Roles) => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const userName = session.user.name
    try {
        await createRoomAction(data, organizationId, userId, userName)
        return {message: "Room created successfully"}
    } catch (error) {
        if (error instanceof Error && "code" in error && error.code === "23505") {
            throw new Error("Room number already exists")
        }
        throw error
    }
}

export const updateRoom = async (data: Omit<MutateRoom, "organizationId">, role: Roles) => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const userName = session.user.name

    if (!data.id) throw new Error("Room ID is required")

    const {id, ...updatedData} = data
    try {
        await updateRoomAction(id, organizationId, updatedData, userId, userName)
    } catch (error) {
        if (error instanceof Error && "code" in error && error.code === "23505") {
            throw new Error("Room number already exists")
        }
        throw error
    }
}

export const setMaintenance = async (data: Omit<SetMaintenance, "id" | "organizationId">, role: Roles) => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const userName = session.user.name

    try {
        await maintenanceAction(organizationId, data, userId, userName)
    } catch (error) {
        console.error("Error setting maintenance:", error)
        throw error
    }
}

export const resolveMaintenance = async (roomId: string, role: Roles, maintenanceLogId?: string) => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const userName = session.user.name

    if (!maintenanceLogId) throw new Error("Maintenance log ID is required")

    try {
        await resolveMaintenanceAction(roomId, organizationId, maintenanceLogId, userId, userName)
    } catch (error) {
        console.error("Error resolving maintenance:", error)
        throw error
    }
}

export const deleteRoom = async (roomId: string, role: Roles) => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const userName = session.user.name
    try {
        await deleteRoomAction(roomId, organizationId, userId, userName)
        return {message: "Room deleted successfully"}
    } catch (error) {
        console.error("Error deleting room:", error)
        throw error
    }
}