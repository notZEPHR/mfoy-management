import z from "zod"
import { REPLACE_EVERY_OPTIONS } from "@/constants/utils"
import type { RawRow } from "@/lib/import/parse-workbook"

// No foreign keys — name is the item's own natural key. "Replace Every" and
// "Last Replaced" drive the replacement-reminder cycle: the first is optional
// (blank = no rotation), the second is its anchor date (blank = start today).
export const LODGE_ITEM_IMPORT_HEADERS = [
    "Item Name",
    "Units",
    "Reminder Level",
    "Units Per Check-in",
    "Replace Every",
    "Last Replaced",
]

export const LodgeItemImportRowSchema = z.object({
    name: z.string().min(2, "Item name must be at least 2 characters"),
    units: z.number({ message: "Units must be a whole number" })
        .int("Units must be a whole number")
        .positive("Units must be greater than 0"),
    // Optional: the reminder threshold. Zero is allowed (remind when fully out).
    reorderThreshold: z.number({ message: "Reminder level must be a whole number" })
        .int("Reminder level must be a whole number")
        .min(0, "Reminder level cannot be negative")
        .nullable(),
    // Optional: units consumed per check-in. Must be positive when given.
    perCheckInUnits: z.number({ message: "Units per check-in must be a whole number" })
        .int("Units per check-in must be a whole number")
        .positive("Units per check-in must be greater than 0")
        .nullable(),
    // Optional rotation period in days. The client maps the dropdown labels to
    // these values; the schema only guards the shape.
    replaceEveryDays: z.number().int().positive().nullable(),
    // Optional anchor date, as an ISO string. Format validated in the check below.
    lastReplacedAt: z.string().nullable(),
})

export type LodgeItemImportRow = z.infer<typeof LodgeItemImportRowSchema>

export type RowIssue = {
    excelRow: number
    messages: string[]
}

export type LodgeItemRowsCheck = {
    valid: LodgeItemImportRow[]
    issues: RowIssue[]
}

const parseNumber = (input: string): number => {
    const text = input.trim().replace(/,/g, "")
    if (text === "") return NaN
    return Number(text)
}

/** Blank optional cell -> null; otherwise the number (NaN if unparseable, caught by the schema). */
const parseOptionalNumber = (input: string): number | null => {
    const text = input.trim().replace(/,/g, "")
    if (text === "") return null
    return Number(text)
}

/** Excel serial or textual date to an ISO yyyy-mm-dd string, or "" if unparseable. */
const toIsoDate = (input: string): string => {
    const text = input.trim()
    if (!text) return ""
    const parsed = Date.parse(text)
    if (Number.isNaN(parsed)) return ""
    return new Date(parsed).toISOString().slice(0, 10)
}

/**
 * Maps a "Replace Every" cell to a day count. Accepts the dropdown label
 * ("3 Months") or the raw day value ("90"), case-insensitively. Blank means no
 * rotation; anything unrecognised is "invalid" so the caller can flag it.
 */
const parseReplaceEvery = (input: string): number | null | "invalid" => {
    const text = input.trim()
    if (text === "") return null
    const needle = text.toLowerCase()
    const match = REPLACE_EVERY_OPTIONS.find(
        (o) => o.label.toLowerCase() === needle || String(o.value) === needle
    )
    return match ? match.value : "invalid"
}

const REPLACE_EVERY_LABELS = REPLACE_EVERY_OPTIONS.map((o) => o.label).join(", ")

/**
 * Validates every row and reports all problems at once. Item name is unique per
 * organisation, so a name repeated within the file is caught here (naming both
 * rows) and one already held by a live item is caught server-side.
 */
export const checkLodgeItemRows = (rows: RawRow[]): LodgeItemRowsCheck => {
    // Names repeated within the file would collide on the unique index at insert,
    // where the error could not be acted on. Caught here, naming both rows.
    const nameRows = new Map<string, number[]>()
    rows.forEach((row) => {
        const name = (row.values["Item Name"] ?? "").trim().toLowerCase()
        if (!name) return
        nameRows.set(name, [...(nameRows.get(name) ?? []), row.excelRow])
    })

    const valid: LodgeItemImportRow[] = []
    const issues: RowIssue[] = []

    rows.forEach((row) => {
        const replaceEvery = parseReplaceEvery(row.values["Replace Every"] ?? "")
        const rawLastReplaced = (row.values["Last Replaced"] ?? "").trim()
        const lastReplacedIso = rawLastReplaced === "" ? null : toIsoDate(rawLastReplaced)

        const candidate = {
            name: (row.values["Item Name"] ?? "").trim(),
            units: parseNumber(row.values["Units"] ?? ""),
            reorderThreshold: parseOptionalNumber(row.values["Reminder Level"] ?? ""),
            perCheckInUnits: parseOptionalNumber(row.values["Units Per Check-in"] ?? ""),
            replaceEveryDays: replaceEvery === "invalid" ? null : replaceEvery,
            // "" here means an unparseable date; carried as null and flagged below.
            lastReplacedAt: lastReplacedIso === "" ? null : lastReplacedIso,
        }

        const parsed = LodgeItemImportRowSchema.safeParse(candidate)
        const messages = parsed.success ? [] : parsed.error.issues.map((issue) => issue.message)

        if (replaceEvery === "invalid") {
            messages.push(`Replace Every must be one of: ${REPLACE_EVERY_LABELS}`)
        }
        if (rawLastReplaced !== "" && lastReplacedIso === "") {
            messages.push("Last Replaced is not a valid date")
        }
        // A date with no cycle to anchor is a mistake: it would be silently dropped.
        if (replaceEvery === null && candidate.lastReplacedAt) {
            messages.push("Last Replaced only applies when Replace Every is set")
        }

        const name = candidate.name.toLowerCase()
        const duplicateOf = name ? (nameRows.get(name) ?? []).filter((n) => n !== row.excelRow) : []
        if (duplicateOf.length > 0) {
            messages.push(`Item name is repeated on row ${duplicateOf.join(", ")} of this file`)
        }

        if (messages.length > 0) {
            issues.push({ excelRow: row.excelRow, messages })
            return
        }
        if (parsed.success) valid.push(parsed.data)
    })

    return { valid, issues }
}
