import z from "zod"
import { MEASUREMENTS } from "@/constants/utils"
import { generateSku, buildAttributesKey } from "@/lib/utils"
import type { AttributeDef } from "@/drizzle/schema/product-type-schema"
import type { RawRow } from "@/lib/import/parse-workbook"

/** The product type this import is scoped to: its category drives the SKU, its
 *  attribute defs drive the columns. */
export type ImportType = {
    id: string
    category: string
    attributes: AttributeDef[]
}

export type SupplierOption = { id: string; name: string }

// Columns are dynamic: one per attribute of the chosen type, between the name
// and the fixed tail. Category is derived from the type, and sku/attributesKey
// are derived from name+attributes, so none of them are columns.
export const buildInventoryHeaders = (defs: AttributeDef[]): string[] => [
    "Name",
    ...defs.map((d) => d.label),
    "Units",
    "Measurement",
    "Buying Price",
    "Selling Price",
    "Supplier",
]

/** Validates the fixed fields; attributes are checked against the type separately. */
const InventoryFixedSchema = z.object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    units: z.number({ message: "Units must be a whole number" }).int("Units must be a whole number").positive("Units must be greater than 0"),
    measurement: z.enum(["kg", "pc", "bgs", "m", "lt"], { message: "Measurement is not one of the allowed values" }),
    buyingPrice: z.number({ message: "Buying Price must be a whole number" }).int("Buying Price must be a whole number").positive("Buying Price must be greater than 0"),
    sellingPrice: z.number({ message: "Selling Price must be a whole number" }).int("Selling Price must be a whole number").positive("Selling Price must be greater than 0"),
    supplierName: z.string().min(1, "Supplier is required"),
})

/** The wire payload. Supplier travels as a name, re-resolved on the server;
 *  category/sku/attributesKey are all derived server-side. */
export const InventoryImportRowSchema = InventoryFixedSchema.extend({
    attributes: z.record(z.string(), z.string()),
})

export type InventoryImportRow = z.infer<typeof InventoryImportRowSchema>

/** A preview row: the validated data plus the fields derived for display. */
export type InventoryPreviewRow = InventoryImportRow & { sku: string }

export type RowIssue = { excelRow: number; messages: string[] }
export type InventoryRowsCheck = { valid: InventoryPreviewRow[]; issues: RowIssue[] }

const parseNumber = (input: string): number => {
    const text = input.trim().replace(/,/g, "")
    if (text === "") return NaN
    return Number(text)
}

const toMeasurement = (input: string): string => {
    const needle = input.trim().toLowerCase()
    if (!needle) return ""
    const match = MEASUREMENTS.find((m) => m.value === needle || m.label.toLowerCase() === needle)
    return match?.value ?? input.trim()
}

const findSupplier = (suppliers: SupplierOption[], input: string): SupplierOption | undefined => {
    const needle = input.trim().toLowerCase()
    if (!needle) return undefined
    return suppliers.find((s) => s.name.trim().toLowerCase() === needle)
}

/**
 * Validates every row against the chosen type and reports all problems at once.
 * Select attributes must match the type's options; the SKU and attributes key
 * are recomputed here for the preview, and the server repeats them. Two rows that
 * resolve to the same product (attributes key) or the same SKU are both flagged,
 * since the file cannot be imported in part.
 */
export const checkInventoryRows = (
    rows: RawRow[],
    type: ImportType,
    suppliers: SupplierOption[],
): InventoryRowsCheck => {
    const defs = type.attributes

    type Pending = { row: RawRow; parsed: InventoryPreviewRow | null; messages: string[]; attrKey: string | null; sku: string | null }
    const pending: Pending[] = []

    rows.forEach((row) => {
        // Build the attribute values, validating select options as we go.
        const attributes: Record<string, string> = {}
        const attrMessages: string[] = []
        defs.forEach((def) => {
            const raw = (row.values[def.label] ?? "").trim()
            if (raw === "") return
            if (def.kind === "select") {
                const options = def.options ?? []
                const match = options.find((o) => o.toLowerCase() === raw.toLowerCase())
                if (!match) {
                    attrMessages.push(`${def.label} must be one of: ${options.join(", ")}`)
                    return
                }
                attributes[def.key] = match
            } else {
                attributes[def.key] = raw
            }
        })

        const supplier = findSupplier(suppliers, row.values["Supplier"] ?? "")

        const candidate = {
            name: (row.values["Name"] ?? "").trim(),
            units: parseNumber(row.values["Units"] ?? ""),
            measurement: toMeasurement(row.values["Measurement"] ?? ""),
            buyingPrice: parseNumber(row.values["Buying Price"] ?? ""),
            sellingPrice: parseNumber(row.values["Selling Price"] ?? ""),
            supplierName: (row.values["Supplier"] ?? "").trim(),
            attributes,
        }

        const parsed = InventoryImportRowSchema.safeParse(candidate)
        const messages = [...(parsed.success ? [] : parsed.error.issues.map((i) => i.message)), ...attrMessages]

        if (candidate.supplierName && !supplier) {
            messages.push(`No supplier named "${candidate.supplierName}" exists`)
        }

        let sku: string | null = null
        let attrKey: string | null = null
        let preview: InventoryPreviewRow | null = null
        if (parsed.success && supplier && messages.length === 0) {
            sku = generateSku(type.category, candidate.name, defs, attributes)
            attrKey = buildAttributesKey(defs, attributes, candidate.name)
            preview = { ...parsed.data, sku }
        }

        pending.push({ row, parsed: preview, messages, attrKey, sku })
    })

    // Second pass: within-file collisions on either unique key.
    pending.forEach((a, i) => {
        if (!a.parsed) return
        for (let j = i + 1; j < pending.length; j++) {
            const b = pending[j]!
            if (!b.parsed) continue
            if (a.attrKey !== null && a.attrKey === b.attrKey) {
                a.messages.push(`Same product as row ${b.row.excelRow}`)
                b.messages.push(`Same product as row ${a.row.excelRow}`)
            } else if (a.sku !== null && a.sku === b.sku) {
                a.messages.push(`Same SKU as row ${b.row.excelRow}; rename to differ`)
                b.messages.push(`Same SKU as row ${a.row.excelRow}; rename to differ`)
            }
        }
    })

    const valid: InventoryPreviewRow[] = []
    const issues: RowIssue[] = []
    pending.forEach(({ row, parsed, messages }) => {
        if (messages.length > 0) {
            issues.push({ excelRow: row.excelRow, messages })
            return
        }
        if (parsed) valid.push(parsed)
    })

    return { valid, issues }
}
