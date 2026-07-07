'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {listOrganizationInvitationsAction} from "@/lib/dal/organization";
import {Roles} from "@/types/utils";

export const listOrganizationInvitations = async (role: Roles) => {
    const {organizationId} = await apiAuthentication()

    if (role !== "owner") throw new Error("Unauthorized")
    try {
        return await listOrganizationInvitationsAction(organizationId)
    } catch (error) {
        throw error
    }
}