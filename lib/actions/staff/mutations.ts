"use server"

import {addStaffAction, updateMemberAction} from "@/lib/dal/staff";
import {apiAuthentication} from "@/lib/server/api-authentication";
import {MembersValues} from "@/app/(root)/(workspace)/team/_components/member-form";
import {deleteMemberAction} from "@/lib/dal/staff";
import {Roles} from "@/types/utils";
import {auth} from "@/lib/auth/auth";
import { headers } from "next/headers";

const MAX_BYTES = 5 * 1024 * 1024;

export const addStaff = async (data: MembersValues, role: Roles) => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const userName = session.user.name

    const {image, isUser, ...rest} = data

    if (image && image instanceof File && image.size > MAX_BYTES) throw new Error("Image size exceeds the limit of 5MB")

    const payload = {
        ...rest,
        email: rest.email && rest.email.trim() !== "" ? rest.email.trim().toLowerCase() : null,
    }

    try {
        return await addStaffAction(payload, organizationId, userId, userName, isUser, image)
    } catch (error) {
        console.error("Error adding staff:", error)
        throw error
    }
};

export const updateStaff = async (data: MembersValues, role: Roles) => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const userName = session.user.name

    if (!data.id) throw new Error("Member ID is required")

    const {id, image, ...rest} = data

    if (image && image instanceof File && image.size > MAX_BYTES) throw new Error("Image size exceeds the limit of 5MB")

    const payload = {
        ...rest,
        email: rest.email && rest.email.trim() !== "" ? rest.email.trim() : null,
    }

    try {
        await updateMemberAction(id, organizationId, payload, userId, userName, image)
    } catch (error) {
        console.error("Error updating staff:", error)
        throw error
    }
}

export const deleteMember = async (memberId: string, role: Roles, email?: string | null) => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const userName = session.user.name

    try {
        if (email) {
            await auth.api.removeMember({
                body: { memberIdOrEmail: email, organizationId},
                headers: await headers()
            })
        }
        await deleteMemberAction(memberId, organizationId, userId, userName)
        return {message: "Member deleted successfully"}
    } catch (error) {
        console.error("Error deleting member:", error)
        throw error
    }
}