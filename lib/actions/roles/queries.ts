'use server'

import {requireOwner} from "@/lib/permissions/resolve";
import {getRolesForOrg, getRoleMembers, seedRolesForOrg} from "@/lib/dal/roles";
import {SYSTEM_ROLE_META} from "@/lib/permissions/presets";
import {sanitizePermissions, type RolePermissions} from "@/lib/permissions/catalog";

export type RoleView = {
    slug: string
    name: string
    description: string
    permissions: RolePermissions
}

// Fixed display order.
const ORDER: Record<string, number> = {owner: 0, admin: 1, member: 2}

/** The org's three roles with their current permissions. Owner-only. */
export const listRoles = async (): Promise<RoleView[]> => {
    const {organizationId} = await requireOwner()

    // Idempotent — guarantees the three system roles exist for older orgs.
    await seedRolesForOrg(organizationId)
    const rows = await getRolesForOrg(organizationId)

    const metaBySlug = new Map(SYSTEM_ROLE_META.map((m) => [m.slug, m]))

    return rows
        .map((r) => ({
            slug: r.slug,
            name: metaBySlug.get(r.slug as never)?.name ?? r.name,
            description: metaBySlug.get(r.slug as never)?.description ?? r.description ?? "",
            permissions: sanitizePermissions(r.permissions),
        }))
        .sort((a, b) => (ORDER[a.slug] ?? 99) - (ORDER[b.slug] ?? 99))
}

export type RoleMember = {
    id: string
    userId: string
    name: string
    image: string | null
    role: string
}

/** Everyone in the org with their role, for the member lists. Owner-only. */
export const listRoleMembers = async (): Promise<RoleMember[]> => {
    const {organizationId} = await requireOwner()
    return getRoleMembers(organizationId)
}
