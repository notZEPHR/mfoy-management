'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {auth} from "@/lib/auth/auth";
import { headers } from "next/headers";
import {Roles} from "@/types/utils";

export const cancelInvitation = async (invitationId: string, role: Roles) => {
    await apiAuthentication()

    if (role !== "owner") throw new Error("Unauthorized")

    try {
        return await auth.api.cancelInvitation({
            body: {invitationId},
            headers: await headers()
        })
    } catch (error) {
        throw error
    }
}

export const updateOrganization = async (name: string, role: Roles) => {
    const {organizationId} = await apiAuthentication()

    if (role !== "owner") throw new Error("Unauthorized")

    try {
        return await auth.api.updateOrganization({
            body: {
                data: {name},
                organizationId
            },
            headers: await headers()
        })
    } catch (error) {
        throw error
    }
}