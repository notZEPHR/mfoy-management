'use server'

import {checkOrganizationSlugAction, listOrganizationInvitationsAction} from "@/lib/dal/organization";
import {requireOwner} from "@/lib/permissions/resolve";

export const listOrganizationInvitations = async () => {
    const {organizationId} = await requireOwner()
    try {
        return await listOrganizationInvitationsAction(organizationId)
    } catch (error) {
        throw error
    }
}

export const checkOrganizationSlug = async (slug: string) => {
    try {
        return await checkOrganizationSlugAction(slug)
    } catch (error) {
        throw error
    }
}
