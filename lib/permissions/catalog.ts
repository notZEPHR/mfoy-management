// Single source of truth for the permission model. Dependency-free so it can be
// imported by the Drizzle schema, the seed script, server enforcement, and the
// client UI without pulling in anything heavy or circular.
//
// A permission is a (resource, action) pair. A role's grants are stored as a map
// of resource -> the actions it may perform on that resource.

export type PermAction = "view" | "create" | "edit" | "delete" | "export"

export const PERM_ACTIONS: { key: PermAction; label: string }[] = [
    { key: "view", label: "View" },
    { key: "create", label: "Create" },
    { key: "edit", label: "Edit" },
    { key: "delete", label: "Delete" },
    { key: "export", label: "Export" },
]

export type OrgScope = "hardware" | "lodge" | "both"
export type ResourceGroup = "operations" | "workspace"

export type ResourceDef = {
    key: string
    label: string
    hint: string
    group: ResourceGroup
    orgType: OrgScope
    actions: PermAction[]
}

// The things a permission can be granted on. `actions` limits which columns are
// real toggles for that row (everything else renders as not-applicable).
export const RESOURCES: ResourceDef[] = [
    // ---- Lodge operations ----
    { key: "bookings", label: "Bookings", hint: "Reservations, check-in & check-out", group: "operations", orgType: "lodge", actions: ["view", "create", "edit", "delete", "export"] },
    { key: "rooms", label: "Rooms", hint: "Room records & maintenance", group: "operations", orgType: "lodge", actions: ["view", "create", "edit", "delete"] },
    { key: "items", label: "Items", hint: "Lodge supplies & consumables", group: "operations", orgType: "lodge", actions: ["view", "create", "edit", "delete", "export"] },
    { key: "reception", label: "Reception", hint: "Shifts & receptionist roster", group: "operations", orgType: "lodge", actions: ["view", "edit"] },
    { key: "payments", label: "Payments", hint: "Guest receipts", group: "operations", orgType: "lodge", actions: ["view", "create", "export"] },

    // ---- Hardware operations ----
    { key: "inventoryTypes", label: "Inventory Types", hint: "Product types & attributes", group: "operations", orgType: "hardware", actions: ["view", "create", "edit", "delete"] },
    { key: "inventory", label: "Inventory", hint: "Stock items & restocks", group: "operations", orgType: "hardware", actions: ["view", "create", "edit", "delete", "export"] },
    { key: "suppliers", label: "Suppliers", hint: "Supplier directory", group: "operations", orgType: "hardware", actions: ["view", "create", "edit", "delete", "export"] },
    { key: "sales", label: "Sales", hint: "Point-of-sale records", group: "operations", orgType: "hardware", actions: ["view", "create", "edit", "delete", "export"] },
    { key: "invoices", label: "Invoices", hint: "Customer invoices", group: "operations", orgType: "hardware", actions: ["view", "create", "edit", "delete", "export"] },

    // ---- Shared operations ----
    { key: "expenses", label: "Expenses", hint: "Costs, salaries & purchases", group: "operations", orgType: "both", actions: ["view", "create", "edit", "delete", "export"] },

    // ---- Workspace (both business types) ----
    { key: "reports", label: "Reports", hint: "Dashboards & analytics", group: "workspace", orgType: "both", actions: ["view", "export"] },
    { key: "team", label: "Team", hint: "Staff & invitations", group: "workspace", orgType: "both", actions: ["view", "create", "edit", "delete"] },
    { key: "roles", label: "Roles & Permissions", hint: "Who can do what", group: "workspace", orgType: "both", actions: ["view", "edit"] },
    { key: "audit", label: "Audit Log", hint: "History of every action", group: "workspace", orgType: "both", actions: ["view"] },
    { key: "settings", label: "Settings", hint: "Organization configuration", group: "workspace", orgType: "both", actions: ["view", "edit"] },
]

export const RESOURCE_GROUPS: { key: ResourceGroup; label: string }[] = [
    { key: "operations", label: "Operations" },
    { key: "workspace", label: "Workspace" },
]

// A single role's grants: resource key -> the actions allowed on it.
export type RolePermissions = Record<string, PermAction[]>

export type RoleSlug = "owner" | "admin" | "member"

/** Resources visible to a given business type (plus the shared "both" ones). */
export const resourcesForOrgType = (orgType: "hardware" | "lodge" | undefined): ResourceDef[] =>
    RESOURCES.filter((r) => r.orgType === "both" || r.orgType === orgType)

/** Every action on every resource — the Owner's effective grant. */
export const fullPermissions = (): RolePermissions =>
    Object.fromEntries(RESOURCES.map((r) => [r.key, [...r.actions]]))

const RESOURCE_BY_KEY = new Map(RESOURCES.map((r) => [r.key, r]))

/**
 * True when `perms` grants `action` on `resource`. Owner is handled by the caller
 * (it always resolves to full access) — this only reads a stored grant map.
 */
export const permits = (perms: RolePermissions | null | undefined, resource: string, action: PermAction): boolean =>
    !!perms?.[resource]?.includes(action)

/** Guards a stored map to only known resources/actions (defends against drift). */
export const sanitizePermissions = (perms: RolePermissions | null | undefined): RolePermissions => {
    const clean: RolePermissions = {}
    if (!perms) return clean
    for (const [resource, actions] of Object.entries(perms)) {
        const def = RESOURCE_BY_KEY.get(resource)
        if (!def) continue
        const allowed = actions.filter((a) => def.actions.includes(a))
        if (allowed.length) clean[resource] = [...new Set(allowed)]
    }
    return clean
}
