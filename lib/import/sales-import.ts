import z from "zod"
import { SALE_STATUS } from "@/constants/utils"
import type { RawRow } from "@/lib/import/parse-workbook"

// Measurement and Amount are not collected: measurement is a property of the
// product and the amount is sellingPrice x quantity, both derived server-side.
// Letting the sheet carry them would only invite values that contradict the
// product record.
export const SALES_IMPORT_HEADERS = ["Date", "Product", "Quantity", "Status"]

/** The inventory facts the client needs to resolve a product and pre-check stock. */
export type ProductOption = {
    id: string
    name: string
    sellingPrice: number
    measurement: string
    units: number
}

/**
 * The wire payload: the product travels as its name, not an id. The server
 * re-resolves it against live inventory so a product deleted or renamed between
 * preview and submit cannot slip through on a stale id.
 */
export const SalesImportRowSchema = z.object({
    date: z.string().refine((value) => !Number.isNaN(Date.parse(value)), "Date is not a valid date"),
    product: z.string().min(1, "Product is required"),
    // The base message also covers a non-numeric cell, which arrives here as NaN.
    quantity: z.number({ message: "Quantity must be a whole number" })
        .int("Quantity must be a whole number")
        .positive("Quantity must be greater than 0"),
    status: z.enum(["completed", "pending"], { message: "Status must be Completed or Pending" }),
})

export type SalesImportRow = z.infer<typeof SalesImportRowSchema>

export type RowIssue = {
    excelRow: number
    messages: string[]
}

export type SalesRowsCheck = {
    valid: SalesImportRow[]
    issues: RowIssue[]
}

const toStatus = (input: string): string => {
    const needle = input.trim().toLowerCase()
    if (!needle) return "completed"
    const match = SALE_STATUS.find((s) => s.value === needle || s.label.toLowerCase() === needle)
    return match?.value ?? input.trim()
}

/** Excel serial or textual date to an ISO yyyy-mm-dd string, or "" if unparseable. */
const toIsoDate = (input: string): string => {
    const text = input.trim()
    if (!text) return ""
    const parsed = Date.parse(text)
    if (Number.isNaN(parsed)) return ""
    return new Date(parsed).toISOString().slice(0, 10)
}

const parseQuantity = (input: string): number => {
    const text = input.trim().replace(/,/g, "")
    if (text === "") return NaN
    return Number(text)
}

/**
 * Validates every row against live inventory and reports all problems at once.
 * Product resolution and the stock check live here so the preview can show them,
 * but the server repeats both authoritatively — nothing is trusted from the client.
 */
export const checkSalesRows = (rows: RawRow[], products: ProductOption[]): SalesRowsCheck => {
    // Names are not unique per organisation, so a name can resolve to zero, one,
    // or several products. Only a single match is usable.
    const byName = new Map<string, ProductOption[]>()
    products.forEach((product) => {
        const key = product.name.trim().toLowerCase()
        byName.set(key, [...(byName.get(key) ?? []), product])
    })

    // Aggregate demand per product across the whole file: three rows selling the
    // same item must be weighed against one stock figure, not three.
    const demand = new Map<string, number>()

    type Pending = { row: RawRow; parsed: SalesImportRow; messages: string[]; productId: string | null }
    const pending: Pending[] = []

    rows.forEach((row) => {
        const candidate = {
            date: toIsoDate(row.values["Date"] ?? ""),
            product: (row.values["Product"] ?? "").trim(),
            quantity: parseQuantity(row.values["Quantity"] ?? ""),
            status: toStatus(row.values["Status"] ?? ""),
        }

        const result = SalesImportRowSchema.safeParse(candidate)
        const messages = result.success ? [] : result.error.issues.map((issue) => issue.message)

        let productId: string | null = null
        if (candidate.product) {
            const matches = byName.get(candidate.product.toLowerCase()) ?? []
            if (matches.length === 0) {
                messages.push(`No product named "${candidate.product}" exists`)
            } else if (matches.length > 1) {
                messages.push(`"${candidate.product}" matches more than one product; rename them to be unique`)
            } else {
                productId = matches[0]!.id
                if (result.success && Number.isFinite(candidate.quantity)) {
                    demand.set(productId, (demand.get(productId) ?? 0) + candidate.quantity)
                }
            }
        }

        pending.push({
            row,
            parsed: result.success ? result.data : (candidate as SalesImportRow),
            messages,
            productId,
        })
    })

    // Second pass: a product whose total demand exceeds its stock taints every
    // row that draws on it, since the file cannot be imported in part.
    const oversold = new Map<string, { available: number; requested: number }>()
    demand.forEach((requested, productId) => {
        const product = products.find((p) => p.id === productId)
        if (product && requested > product.units) {
            oversold.set(productId, { available: product.units, requested })
        }
    })

    const valid: SalesImportRow[] = []
    const issues: RowIssue[] = []

    pending.forEach(({ row, parsed, messages, productId }) => {
        const rowMessages = [...messages]
        if (productId && oversold.has(productId)) {
            const { available, requested } = oversold.get(productId)!
            rowMessages.push(
                `Not enough "${parsed.product}" in stock: ${available} available, this file sells ${requested}`
            )
        }

        if (rowMessages.length > 0) {
            issues.push({ excelRow: row.excelRow, messages: rowMessages })
            return
        }
        valid.push(parsed)
    })

    return { valid, issues }
}
