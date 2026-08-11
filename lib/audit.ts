// Shapes and helpers for the audit trail written into recent_activity.metadata.
// Kept dependency-free (no schema imports) so the Drizzle schema can import the
// type without a circular reference.

export type AuditChange = {
    field: string
    from: unknown
    to: unknown
}

export type AuditAction = "create" | "update" | "delete" | "import" | "restock" | "status"

/**
 * The structured "what changed" payload attached to every logged action.
 * - create: `after` snapshot of the new row
 * - update: `changes` diff of the fields that actually moved
 * - delete: `before` snapshot of the row as it stood
 * - import: `count` of rows affected
 * - restock/status: a `label` and optionally a small `changes` list
 */
export type AuditMeta = {
    entity: string
    entityId?: string
    action: AuditAction
    label?: string
    before?: Record<string, unknown> | null
    after?: Record<string, unknown> | null
    changes?: AuditChange[]
    count?: number
}

// Normalises a value for equality comparison only. Dates collapse to ISO,
// undefined to null, and plain objects/arrays to their JSON so a jsonb column
// (e.g. inventory attributes) diffs by content rather than identity.
const norm = (v: unknown): unknown => {
    if (v instanceof Date) return v.toISOString()
    if (v === undefined) return null
    if (v !== null && typeof v === "object") return JSON.stringify(v)
    return v
}

/**
 * Diffs the given fields between a pre-update snapshot and the incoming data,
 * returning only the fields that changed. A field absent from `after` is left
 * untouched (a partial update), never reported as a change to null.
 */
export const buildChanges = (
    before: Record<string, unknown> | null | undefined,
    after: Record<string, unknown> | null | undefined,
    fields: string[],
): AuditChange[] => {
    const changes: AuditChange[] = []
    for (const field of fields) {
        if (!after || !(field in after)) continue
        const from = before?.[field]
        const to = after[field]
        if (norm(from) === norm(to)) continue
        changes.push({ field, from: from ?? null, to: to ?? null })
    }
    return changes
}

export type AuditOrgScope = "hardware" | "lodge" | "both"

// Groups the raw activity `type` values into the categories the audit log
// filters by. Kept here (not in constants) so both the client filter UI and the
// server action resolve a category to the same set of types. `orgType` scopes a
// category to the business it belongs to so a lodge never sees "Suppliers" and a
// hardware store never sees "Rooms".
export const AUDIT_CATEGORIES: { label: string; value: string; orgType: AuditOrgScope; types: string[] }[] = [
    {
        label: "Bookings",
        value: "bookings",
        orgType: "lodge",
        types: ["bookingCreated", "bookingUpdated", "bookingImported", "bookingCancelled", "bookingNoShow", "checkIn", "checkOut"],
    },
    {
        label: "Rooms",
        value: "rooms",
        orgType: "lodge",
        types: ["roomCreated", "roomUpdated", "roomDeleted", "maintenanceCreated", "maintenanceResolved"],
    },
    {
        label: "Items",
        value: "items",
        orgType: "lodge",
        types: ["itemCreated", "itemUpdated", "itemImported", "itemDeleted"],
    },
    {
        label: "Sales",
        value: "sales",
        orgType: "hardware",
        types: ["saleCreated", "saleUpdated", "saleImported"],
    },
    {
        label: "Invoices",
        value: "invoices",
        orgType: "hardware",
        types: ["invoiceCreated", "invoicePaid", "invoiceVoided"],
    },
    {
        label: "Inventory",
        value: "inventory",
        orgType: "hardware",
        types: ["inventoryCreated", "inventoryUpdated", "inventoryImported", "inventoryRestocked", "inventoryDeleted"],
    },
    {
        label: "Suppliers",
        value: "suppliers",
        orgType: "hardware",
        types: ["supplierCreated", "supplierUpdated", "supplierImported", "supplierDeleted"],
    },
    {
        label: "Expenses",
        value: "expenses",
        orgType: "both",
        types: ["expenseCreated", "expenseUpdated", "expenseImported", "expenseDeleted"],
    },
    {
        label: "Staff",
        value: "staff",
        orgType: "both",
        types: ["staffCreated", "staffUpdated", "staffDeleted"],
    },
    {
        label: "Roles",
        value: "roles",
        orgType: "both",
        types: ["roleUpdated"],
    },
]

/** Categories visible to a given business type (plus the "both" categories). */
export const categoriesForOrgType = (orgType: "hardware" | "lodge" | undefined) =>
    AUDIT_CATEGORIES.filter((c) => c.orgType === "both" || c.orgType === orgType)

/** Resolves a category value to its set of activity types (empty = no filter). */
export const typesForCategory = (category: string | undefined): string[] =>
    AUDIT_CATEGORIES.find((c) => c.value === category)?.types ?? []

/** Picks a readable subset of a row for a before/after snapshot. */
export const snapshot = (
    row: Record<string, unknown> | null | undefined,
    fields: string[],
): Record<string, unknown> | null => {
    if (!row) return null
    const out: Record<string, unknown> = {}
    for (const field of fields) {
        if (field in row) out[field] = row[field]
    }
    return out
}
