import z from "zod"
import { COUNTRIES, SUPPLIER_STATUS } from "@/constants/utils"
import { toLocalPhone } from "@/lib/utils"
import type { RawRow } from "@/lib/import/parse-workbook"

export const SUPPLIER_IMPORT_HEADERS = [
    "Supplier Name",
    "Contact Person",
    "Phone",
    "Email",
    "Region",
    "Country",
    "Status",
]

/**
 * Shape accepted by the import Server Function. Deliberately mirrors SupplierSchema
 * rather than the table: organizationId and createdBy come from the session, and
 * id/timestamps come from column defaults, so none of them belong in a spreadsheet.
 */
export const SupplierImportRowSchema = z.object({
    name: z.string().min(2, "Supplier name must be at least 2 characters"),
    contact: z.string().nullable(),
    phone: z.string().nullable(),
    // Blank must land as null, never "". The unique index on (organizationId, email)
    // treats every "" as the same value, so a second blank-email supplier would
    // collide, whereas Postgres permits any number of NULLs.
    email: z.email("Email is not a valid address").nullable(),
    region: z.string().min(1, "Region is required"),
    country: z.enum(["TZ", "UG", "KE", "CHN"], { message: "Country is not one of the allowed values" }),
    status: z.enum(["active", "inactive"], { message: "Status must be Active or Inactive" }),
})

export type SupplierImportRow = z.infer<typeof SupplierImportRowSchema>

/** A row the user has to go and fix, addressed by the row number Excel shows. */
export type RowIssue = {
    excelRow: number
    messages: string[]
}

export type SupplierRowsCheck = {
    valid: SupplierImportRow[]
    issues: RowIssue[]
}

const blankToNull = (value: string) => (value.trim() === "" ? null : value.trim())

/**
 * Accepts either the stored value or the label shown in the template dropdown,
 * case-insensitively — a user who typed "Tanzania" or "tanzania" over the
 * dropdown should not be punished for it.
 */
const toStoredValue = (options: { label: string; value: string }[], input: string) => {
    const needle = input.trim().toLowerCase()
    if (!needle) return ""
    const match = options.find(
        (option) => option.value.toLowerCase() === needle || option.label.toLowerCase() === needle
    )
    return match?.value ?? input.trim()
}

/**
 * Validates every row and reports all of them at once. Rows are never partially
 * imported, so this exists to tell the user everything that is wrong in one pass
 * rather than making them fix one row per attempt.
 */
export const checkSupplierRows = (rows: RawRow[]): SupplierRowsCheck => {
    const valid: SupplierImportRow[] = []
    const issues: RowIssue[] = []

    // Email is the natural key for a supplier within an organisation, so a file
    // that repeats one would fail at the insert with a constraint error the user
    // could not act on. Caught here instead, naming both rows.
    const emailRows = new Map<string, number[]>()
    rows.forEach((row) => {
        const email = (row.values["Email"] ?? "").trim().toLowerCase()
        if (!email) return
        emailRows.set(email, [...(emailRows.get(email) ?? []), row.excelRow])
    })

    rows.forEach((row) => {
        // Phone is validated outside the schema so a stripped leading zero is
        // recovered and letters are caught, storing the local 0XXXXXXXXX form the
        // manual form uses. Blank stays null — phone is optional.
        const rawPhone = (row.values["Phone"] ?? "").trim()
        const phone = rawPhone === "" ? null : toLocalPhone(rawPhone)
        const phoneInvalid = rawPhone !== "" && phone === null

        const candidate = {
            name: (row.values["Supplier Name"] ?? "").trim(),
            contact: blankToNull(row.values["Contact Person"] ?? ""),
            phone,
            email: blankToNull(row.values["Email"] ?? ""),
            region: (row.values["Region"] ?? "").trim(),
            country: toStoredValue(COUNTRIES, row.values["Country"] ?? ""),
            status: toStoredValue(SUPPLIER_STATUS, row.values["Status"] ?? "") || "active",
        }

        const parsed = SupplierImportRowSchema.safeParse(candidate)
        const messages = parsed.success ? [] : parsed.error.issues.map((issue) => issue.message)

        if (phoneInvalid) messages.push("Phone is not a valid number (e.g. 0712345678)")

        const email = candidate.email?.toLowerCase()
        const duplicateOf = email ? (emailRows.get(email) ?? []).filter((n) => n !== row.excelRow) : []
        if (duplicateOf.length > 0) {
            messages.push(`Email is repeated on row ${duplicateOf.join(", ")} of this file`)
        }

        if (messages.length > 0) {
            issues.push({ excelRow: row.excelRow, messages })
            return
        }
        if (parsed.success) valid.push(parsed.data)
    })

    return { valid, issues }
}
