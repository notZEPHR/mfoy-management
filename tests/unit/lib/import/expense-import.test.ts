import { checkExpenseRows, type StaffOption } from "@/lib/import/expense-import"
import type { RawRow } from "@/lib/import/parse-workbook"

const row = (excelRow: number, values: Partial<Record<string, string>>): RawRow => ({
    excelRow,
    values: { Date: "", Type: "", Receiver: "", Amount: "", Description: "", ...values },
})

const staff = (over: Partial<StaffOption> = {}): StaffOption => ({ id: "s1", name: "Jane Doe", ...over })

const expenseRow = { Date: "2026-07-01", Type: "expense", Receiver: "TANESCO", Amount: "50000", Description: "Power bill" }
const salaryRow = { Date: "2026-07-01", Type: "salary", Receiver: "Jane Doe", Amount: "800000", Description: "" }

describe("checkExpenseRows", () => {
    describe("an expense row", () => {
        it("is accepted with free-text receiver", () => {
            const { valid, issues } = checkExpenseRows([row(2, expenseRow)], [])

            expect(issues).toHaveLength(0)
            expect(valid).toEqual([
                { date: "2026-07-01", type: "expense", receiver: "TANESCO", amount: 50000, description: "Power bill" },
            ])
        })

        it("accepts the Type label as well as the value", () => {
            const { valid } = checkExpenseRows([row(2, { ...expenseRow, Type: "Expense" })], [])
            expect(valid[0]?.type).toBe("expense")
        })

        it("does not require the receiver to match any staff member", () => {
            const { issues } = checkExpenseRows([row(2, { ...expenseRow, Receiver: "Some Vendor Ltd" })], [staff()])
            expect(issues).toHaveLength(0)
        })

        it("rejects an expense with no receiver", () => {
            const { valid, issues } = checkExpenseRows([row(2, { ...expenseRow, Receiver: "" })], [])
            expect(valid).toHaveLength(0)
            expect(issues[0]?.messages.join(" ")).toMatch(/receiver/i)
        })

        it("keeps a blank description as null", () => {
            const { valid } = checkExpenseRows([row(2, { ...expenseRow, Description: "" })], [])
            expect(valid[0]?.description).toBeNull()
        })
    })

    describe("a salary row", () => {
        it("is accepted when the receiver names one staff member", () => {
            const { valid, issues } = checkExpenseRows([row(2, salaryRow)], [staff()])

            expect(issues).toHaveLength(0)
            // Receiver travels raw; the server resolves it to an employeeId.
            expect(valid[0]).toMatchObject({ type: "salary", receiver: "Jane Doe" })
        })

        it("resolves the staff name case-insensitively", () => {
            const { issues } = checkExpenseRows([row(2, { ...salaryRow, Receiver: "jane doe" })], [staff()])
            expect(issues).toHaveLength(0)
        })

        it("rejects a salary whose receiver is not a staff member", () => {
            const { valid, issues } = checkExpenseRows([row(2, { ...salaryRow, Receiver: "Ghost" })], [staff()])
            expect(valid).toHaveLength(0)
            expect(issues[0]?.messages.join(" ")).toMatch(/no staff member named/i)
        })

        it("rejects a salary whose receiver matches more than one staff member", () => {
            const two = [staff({ id: "a" }), staff({ id: "b" })]
            const { valid, issues } = checkExpenseRows([row(2, salaryRow)], two)
            expect(valid).toHaveLength(0)
            expect(issues[0]?.messages.join(" ")).toMatch(/more than one/i)
        })

        it("rejects a salary with no receiver", () => {
            const { issues } = checkExpenseRows([row(2, { ...salaryRow, Receiver: "" })], [staff()])
            expect(issues[0]?.messages.join(" ")).toMatch(/staff member name/i)
        })
    })

    describe("shared field validation", () => {
        it("rejects an unknown type", () => {
            const { issues } = checkExpenseRows([row(2, { ...expenseRow, Type: "purchase" })], [])
            expect(issues[0]?.messages.join(" ")).toMatch(/type/i)
        })

        it("rejects a non-numeric or non-positive amount", () => {
            expect(checkExpenseRows([row(2, { ...expenseRow, Amount: "lots" })], []).issues).toHaveLength(1)
            expect(checkExpenseRows([row(2, { ...expenseRow, Amount: "0" })], []).issues).toHaveLength(1)
        })

        it("rejects an invalid date", () => {
            const { issues } = checkExpenseRows([row(2, { ...expenseRow, Date: "nope" })], [])
            expect(issues[0]?.messages.join(" ")).toMatch(/date/i)
        })
    })

    it("still returns the good rows in valid so a partial count can be shown", () => {
        const { valid, issues } = checkExpenseRows(
            [row(2, expenseRow), row(3, { ...salaryRow, Receiver: "Ghost" })],
            [staff()]
        )

        expect(valid).toHaveLength(1)
        expect(issues).toHaveLength(1)
        expect(issues[0]?.excelRow).toBe(3)
    })
})
