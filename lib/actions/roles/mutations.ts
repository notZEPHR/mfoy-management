'use server'

import {requireOwner} from "@/lib/permissions/resolve";
import {updateRolePermissions} from "@/lib/dal/roles";
import {recommendedFor} from "@/lib/permissions/presets";
import type {RolePermissions, RoleSlug} from "@/lib/permissions/catalog";

// Only these two are editable — the owner always has full access.
const EDITABLE: RoleSlug[] = ["admin", "member"]

const assertEditable = (slug: string): RoleSlug => {
    if (!EDITABLE.includes(slug as RoleSlug)) throw new Error("This role can't be edited")
    return slug as RoleSlug
}

/** Overwrite a role's permissions. Owner-only. */
export const saveRolePermissions = async (slug: string, permissions: RolePermissions) => {
    const {organizationId} = await requireOwner()
    const editable = assertEditable(slug)
    return updateRolePermissions(organizationId, editable, permissions)
}

/** Reset a role to its recommended preset (currently only Member has one). Owner-only. */
export const applyRecommendedDefaults = async (slug: string) => {
    const {organizationId} = await requireOwner()
    const editable = assertEditable(slug)
    const recommended = recommendedFor(editable)
    if (!recommended) throw new Error("No recommended defaults for this role")
    return updateRolePermissions(organizationId, editable, recommended)
}
