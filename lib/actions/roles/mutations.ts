'use server'

import {requireOwner} from "@/lib/permissions/resolve";
import {updateRolePermissions} from "@/lib/dal/roles";
import {recommendedFor, SYSTEM_ROLE_META} from "@/lib/permissions/presets";
import type {RolePermissions, RoleSlug} from "@/lib/permissions/catalog";

// Only these two are editable — the owner always has full access.
const EDITABLE: RoleSlug[] = ["admin", "member"]

const assertEditable = (slug: string): RoleSlug => {
    if (!EDITABLE.includes(slug as RoleSlug)) throw new Error("This role can't be edited")
    return slug as RoleSlug
}

const roleName = (slug: RoleSlug) => SYSTEM_ROLE_META.find((m) => m.slug === slug)?.name ?? slug

/** Overwrite a role's permissions. Owner-only. Logged to the audit trail. */
export const saveRolePermissions = async (slug: string, permissions: RolePermissions) => {
    const {organizationId, userId, userName} = await requireOwner()
    const editable = assertEditable(slug)
    return updateRolePermissions(
        organizationId, editable, permissions,
        {userId, userName},
        `Updated the ${roleName(editable)} role's permissions`,
    )
}

/** Reset a role to its recommended preset (currently only Member has one). Owner-only. */
export const applyRecommendedDefaults = async (slug: string) => {
    const {organizationId, userId, userName} = await requireOwner()
    const editable = assertEditable(slug)
    const recommended = recommendedFor(editable)
    if (!recommended) throw new Error("No recommended defaults for this role")
    return updateRolePermissions(
        organizationId, editable, recommended,
        {userId, userName},
        `Applied recommended defaults to the ${roleName(editable)} role`,
    )
}
