// Default permission sets for the three system roles, plus the opt-in
// "recommended" set for Member.
//
// IMPORTANT: BASELINE presets reproduce the app's CURRENT effective access,
// derived from the existing `if (role !== "admin" && role !== "owner")` checks in
// lib/actions/**. Seeding with these makes the migration a no-op — nobody gains
// or loses access at cutover. Owner is always full access (never stored).
//
// MEMBER_RECOMMENDED is a deliberately more generous set the owner can apply from
// the Roles page with one click — an explicit choice, never applied automatically.

import {fullPermissions, type RolePermissions, type RoleSlug} from "./catalog"

export type SystemRoleMeta = {
    slug: RoleSlug
    name: string
    description: string
}

export const SYSTEM_ROLE_META: SystemRoleMeta[] = [
    { slug: "owner", name: "Owner", description: "Full, unrestricted access to everything." },
    { slug: "admin", name: "Admin", description: "Runs day-to-day operations; can't manage roles, settings, or the audit log." },
    { slug: "member", name: "Member", description: "Front-line staff. Access is granted by the owner." },
]

// Admin today can do everything gated by "admin || owner": all operations, team,
// and reports. It is blocked from the owner-only areas: roles, audit, and
// organization settings. (Notification settings are admin-accessible, hence the
// "view" grant on settings — org-level edits remain owner-only.)
const ADMIN_BASELINE: RolePermissions = {
    bookings: ["view", "create", "edit", "delete", "export"],
    rooms: ["view", "create", "edit", "delete"],
    items: ["view", "create", "edit", "delete", "export"],
    reception: ["view", "edit"],
    payments: ["view", "create", "export"],
    inventoryTypes: ["view", "create", "edit", "delete"],
    inventory: ["view", "create", "edit", "delete", "export"],
    suppliers: ["view", "create", "edit", "delete", "export"],
    sales: ["view", "create", "edit", "delete", "export"],
    invoices: ["view", "create", "edit", "delete", "export"],
    expenses: ["view", "create", "edit", "delete", "export"],
    reports: ["view", "export"],
    team: ["view", "create", "edit", "delete"],
    settings: ["view"],
    // roles + audit: owner-only, so no grant.
}

// Member today is gated out of every operational action — an empty grant mirrors
// that exactly.
const MEMBER_BASELINE: RolePermissions = {}

// The opt-in preset: sensible front-line access without destructive or workspace
// power. Applied only when the owner clicks "Apply recommended defaults".
const MEMBER_RECOMMENDED: RolePermissions = {
    bookings: ["view", "create", "edit"],
    rooms: ["view", "edit"],
    items: ["view", "create", "edit"],
    reception: ["view"],
    payments: ["view", "create"],
    inventoryTypes: ["view"],
    inventory: ["view", "create", "edit"],
    suppliers: ["view"],
    sales: ["view", "create", "edit"],
    invoices: ["view", "create"],
    expenses: ["view", "create"],
}

/** The grant a role is seeded with. Owner is computed as full access. */
export const baselineFor = (slug: RoleSlug): RolePermissions => {
    switch (slug) {
        case "owner": return fullPermissions()
        case "admin": return ADMIN_BASELINE
        case "member": return MEMBER_BASELINE
    }
}

export const recommendedFor = (slug: RoleSlug): RolePermissions | null =>
    slug === "member" ? MEMBER_RECOMMENDED : null
