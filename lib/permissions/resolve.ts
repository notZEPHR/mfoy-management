import "server-only"
import {cache} from "react"
import {headers} from "next/headers"
import {auth} from "@/lib/auth/auth"
import {apiAuthentication} from "@/lib/server/api-authentication"
import {getRolePermissions, seedRolesForOrg} from "@/lib/dal/roles"
import {fullPermissions, permits, type PermAction, type RolePermissions, type RoleSlug} from "./catalog"

const KNOWN: RoleSlug[] = ["owner", "admin", "member"]

const mergePermissions = (a: RolePermissions, b: RolePermissions): RolePermissions => {
    const out: RolePermissions = {...a}
    for (const [resource, actions] of Object.entries(b)) {
        out[resource] = [...new Set([...(out[resource] ?? []), ...actions])]
    }
    return out
}

export type ViewerAccess = {
    userId: string
    organizationId: string
    userName: string
    slug: string
    isOwner: boolean
    permissions: RolePermissions
}

/**
 * Resolves the caller's effective permissions for their active organization,
 * derived from the server session — never from a client argument. Cached per
 * request so a page's many checks share one resolution.
 *
 * Owner short-circuits to full access. If an org somehow has no seeded roles
 * (created before the backfill), it is seeded lazily on first miss so no request
 * ever resolves to an empty map by accident.
 */
export const getViewerAccess = cache(async (): Promise<ViewerAccess> => {
    const {userId, organizationId, session} = await apiAuthentication()
    const userName = session.user.name

    const member = await auth.api.getActiveMember({headers: await headers()})
    const tokens = (member?.role ?? "").split(",").map((t) => t.trim()).filter(Boolean)

    if (tokens.includes("owner")) {
        return {userId, organizationId, userName, slug: "owner", isOwner: true, permissions: fullPermissions()}
    }

    let permissions: RolePermissions = {}
    for (const token of tokens) {
        if (!KNOWN.includes(token as RoleSlug)) continue
        let perms = await getRolePermissions(organizationId, token as RoleSlug)
        if (perms === null) {
            await seedRolesForOrg(organizationId)
            perms = await getRolePermissions(organizationId, token as RoleSlug)
        }
        if (perms) permissions = mergePermissions(permissions, perms)
    }

    return {userId, organizationId, userName, slug: tokens[0] ?? "member", isOwner: false, permissions}
})

/** Non-throwing check — for conditional server logic. */
export const hasPermission = async (resource: string, action: PermAction): Promise<boolean> => {
    const {isOwner, permissions} = await getViewerAccess()
    return isOwner || permits(permissions, resource, action)
}

/** Gate for owner-only actions (org settings, invitations). */
export const requireOwner = async (): Promise<{ userId: string; organizationId: string; userName: string }> => {
    const access = await getViewerAccess()
    if (!access.isOwner) throw new Error("Unauthorized")
    return {userId: access.userId, organizationId: access.organizationId, userName: access.userName}
}

/**
 * Gate for a server action. Throws "Unauthorized" when the caller lacks the
 * permission; otherwise returns the resolved org/user so callers can drop their
 * separate apiAuthentication() call.
 */
export const requirePermission = async (
    resource: string,
    action: PermAction,
): Promise<{ userId: string; organizationId: string; userName: string }> => {
    const access = await getViewerAccess()
    if (!access.isOwner && !permits(access.permissions, resource, action)) {
        throw new Error("Unauthorized")
    }
    return {userId: access.userId, organizationId: access.organizationId, userName: access.userName}
}
