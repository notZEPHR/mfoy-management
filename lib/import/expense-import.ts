import z from "zod"
import { EXPENSE_TYPES } from "@/constants/utils"
import type { RawRow } from "@/lib/import/parse-workbook"

export const EXPENSE_IMPORT_HEADERS = ["Date", "Type", "Receiver", "Amount", "Description"]

/** The staff facts the client needs to resolve a salary's recipient to an id. */
export type StaffOption = {
    id: string
    name: string
}

/**
 * The wire payload. Receiver means different things by type, so it travels raw:
 * for an expense it is free text stored as-is; for a salary it is a staff name
 * the server re-resolves to an employeeId against live staff, exactly as the
 * sales import re-resolves product names.
 */
export const ExpenseImportRowSchema = z.object({
    date: z.string().refine((value) => !Number.isNaN(Date.parse(value)), "Date is not a valid date"),
    type: z.enum(["expense", "salary"], { message: "Type must be Expense or Salary" }),
    receiver: z.string().nullable(),
    amount: z.number({ message: "Amount must be a number" })
        .int("Amount must be a whole number")
        .positive("Amount must be greater than 0"),
    description: z.string().nullable(),
})

export type ExpenseImportRow = z.infer<typeof ExpenseImportRowSchema>

export type RowIssue = {
    excelRow: number
    messages: string[]
}

export type ExpenseRowsCheck = {
    valid: ExpenseImportRow[]
    issues: RowIssue[]
}

const blankToNull = (value: string) => (value.trim() === "" ? null : value.trim())

const toType = (input: string): string => {
    const needle = input.trim().toLowerCase()
    if (!needle) return ""
    const match = EXPENSE_TYPES.find((t) => t.value === needle || t.label.toLowerCase() === needle)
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

const parseAmount = (input: string): number => {
    const text = input.trim().replace(/,/g, "")
    if (text === "") return NaN
    return Number(text)
}

/**
 * Validates every row and reports all problems at once. A salary row's Receiver
 * must name exactly one staff member; an expense row's Receiver is free text.
 * Staff resolution is repeated authoritatively on the server.
 */
export const checkExpenseRows = (rows: RawRow[], staff: StaffOption[]): ExpenseRowsCheck => {
    // Staff names are not unique, so a name can resolve to zero, one, or several.
    const byName = new Map<string, StaffOption[]>()
    staff.forEach((member) => {
        const key = member.name.trim().toLowerCase()
        byName.set(key, [...(byName.get(key) ?? []), member])
    })

    const valid: ExpenseImportRow[] = []
    const issues: RowIssue[] = []

    rows.forEach((row) => {
        const candidate = {
            date: toIsoDate(row.values["Date"] ?? ""),
            type: toType(row.values["Type"] ?? ""),
            receiver: blankToNull(row.values["Receiver"] ?? ""),
            amount: parseAmount(row.values["Amount"] ?? ""),
            description: blankToNull(row.values["Description"] ?? ""),
        }

        const parsed = ExpenseImportRowSchema.safeParse(candidate)
        const messages = parsed.success ? [] : parsed.error.issues.map((issue) => issue.message)

        // Receiver rules depend on type, which the schema cannot express alone.
        if (candidate.type === "salary") {
            if (!candidate.receiver) {
                messages.push("Salary needs a staff member name in Receiver")
            } else {
                const matches = byName.get(candidate.receiver.toLowerCase()) ?? []
                if (matches.length === 0) {
                    messages.push(`No staff member named "${candidate.receiver}" exists`)
                } else if (matches.length > 1) {
                    messages.push(`"${candidate.receiver}" matches more than one staff member; rename them to be unique`)
                }
            }
        } else if (candidate.type === "expense" && !candidate.receiver) {
            messages.push("Expense needs a Receiver")
        }

        if (messages.length > 0) {
            issues.push({ excelRow: row.excelRow, messages })
            return
        }
        if (parsed.success) valid.push(parsed.data)
    })

    return { valid, issues }
}
