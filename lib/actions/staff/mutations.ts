"use server"

import {addStaffAction, updateMemberAction} from "@/lib/dal/staff";
import {apiAuthentication} from "@/lib/server/api-authentication";
import {MembersValues} from "@/app/(root)/(workspace)/team/_components/member-form";
import {deleteMemberAction} from "@/lib/dal/staff";

export const addStaff = async (data: MembersValues) => {
    const {organizationId, userId, session} = await apiAuthentication()
    const userName = session.user.name

    const {image, isUser, ...rest} = data
    const payload = {
        ...rest,
        email: rest.email && rest.email.trim() !== "" ? rest.email.trim() : null,
    }

    try {
        return await addStaffAction(payload, organizationId, userId, userName, isUser, image)
    } catch (error) {
        console.error("Error adding staff:", error)
        throw error
    }
};

export const updateStaff = async (data: MembersValues) => {
    const {organizationId, userId, session} = await apiAuthentication()
    const userName = session.user.name

    if (!data.id) throw new Error("Member ID is required")

    const {id, image, ...rest} = data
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

export const deleteMember = async (memberId: string) => {
    const {organizationId, userId, session} = await apiAuthentication()
    const userName = session.user.name
    try {
        await deleteMemberAction(memberId, organizationId, userId, userName)
        return {message: "Member deleted successfully"}
    } catch (error) {
        console.error("Error deleting member:", error)
        throw error
    }
}