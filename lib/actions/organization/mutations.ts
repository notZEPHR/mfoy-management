'use server'

import {auth} from "@/lib/auth/auth";
import { headers } from "next/headers";
import {requireOwner} from "@/lib/permissions/resolve";

export const cancelInvitation = async (invitationId: string) => {
    await requireOwner()

    try {
        return await auth.api.cancelInvitation({
            body: {invitationId},
            headers: await headers()
        })
    } catch (error) {
        throw error
    }
}

export const updateOrganization = async (name: string) => {
    const {organizationId} = await requireOwner()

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
