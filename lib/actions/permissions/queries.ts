'use server'

import {getViewerAccess} from "@/lib/permissions/resolve";
import type {RolePermissions} from "@/lib/permissions/catalog";

export type MyPermissions = {
    isOwner: boolean
    slug: string
    permissions: RolePermissions
}

/**
 * The current viewer's effective permissions for the active org, for the client
 * to hide/disable what they can't do. Server-derived and authoritative — the UI
 * gate is a convenience; the real enforcement is in each server action.
 */
export const getMyPermissions = async (): Promise<MyPermissions> => {
    const {isOwner, slug, permissions} = await getViewerAccess()
    return {isOwner, slug, permissions}
}
