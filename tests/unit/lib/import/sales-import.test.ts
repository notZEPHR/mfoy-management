import { checkSalesRows, type ProductOption } from "@/lib/import/sales-import"
import type { RawRow } from "@/lib/import/parse-workbook"

const row = (excelRow: number, values: Partial<Record<string, string>>): RawRow => ({
    excelRow,
    values: { Date: "", Product: "", Quantity: "", Status: "", ...values },
})

const product = (over: Partial<ProductOption> = {}): ProductOption => ({
    id: "p1",
    name: "Cement",
    sellingPrice: 10_000,
    measurement: "bgs",
    units: 100,
    ...over,
})

const validRow = { Date: "2026-07-01", Product: "Cement", Quantity: "5", Status: "completed" }

describe("checkSalesRows", () => {
    describe("a clean row", () => {
        it("is accepted and normalised", () => {
            const { valid, issues } = checkSalesRows([row(2, validRow)], [product()])

            expect(issues).toHaveLength(0)
            expect(valid).toEqual([
                { date: "2026-07-01", product: "Cement", quantity: 5, status: "completed" },
            ])
        })

        it("resolves the product name case-insensitively", () => {
            const { issues } = checkSalesRows([row(2, { ...validRow, Product: "cement" })], [product()])
            expect(issues).toHaveLength(0)
        })

        it("accepts the status label as well as the value", () => {
            const { valid } = checkSalesRows([row(2, { ...validRow, Status: "Completed" })], [product()])
            expect(valid[0]?.status).toBe("completed")
        })

        it("defaults a blank status to completed", () => {
            const { valid, issues } = checkSalesRows([row(2, { ...validRow, Status: "" })], [product()])
            expect(issues).toHaveLength(0)
            expect(valid[0]?.status).toBe("completed")
        })
    })

    describe("product resolution", () => {
        it("rejects a product that does not exist", () => {
            const { valid, issues } = checkSalesRows([row(2, { ...validRow, Product: "Ghost" })], [product()])
            expect(valid).toHaveLength(0)
            expect(issues[0]?.messages.join(" ")).toMatch(/no product named/i)
        })

        it("rejects a name that matches more than one product", () => {
            const products = [product({ id: "a" }), product({ id: "b" })]
            const { valid, issues } = checkSalesRows([row(2, validRow)], products)
            expect(valid).toHaveLength(0)
            expect(issues[0]?.messages.join(" ")).toMatch(/more than one/i)
        })
    })

    describe("field validation", () => {
        it("rejects a non-numeric quantity", () => {
            const { issues } = checkSalesRows([row(2, { ...validRow, Quantity: "lots" })], [product()])
            expect(issues[0]?.messages.join(" ")).toMatch(/quantity/i)
        })

        it("rejects a zero or negative quantity", () => {
            expect(checkSalesRows([row(2, { ...validRow, Quantity: "0" })], [product()]).issues).toHaveLength(1)
            expect(checkSalesRows([row(2, { ...validRow, Quantity: "-3" })], [product()]).issues).toHaveLength(1)
        })

        it("rejects a fractional quantity", () => {
            const { issues } = checkSalesRows([row(2, { ...validRow, Quantity: "2.5" })], [product()])
            expect(issues[0]?.messages.join(" ")).toMatch(/whole number/i)
        })

        it("rejects an invalid date", () => {
            const { issues } = checkSalesRows([row(2, { ...validRow, Date: "not-a-date" })], [product()])
            expect(issues[0]?.messages.join(" ")).toMatch(/date/i)
        })
    })

    describe("aggregate stock across rows", () => {
        // The whole file is weighed against one stock figure, not each row alone.
        it("rejects when several rows together exceed stock", () => {
            const rows = [
                row(2, { ...validRow, Quantity: "60" }),
                row(3, { ...validRow, Quantity: "50" }),
            ]
            const { valid, issues } = checkSalesRows(rows, [product({ units: 100 })])

            expect(valid).toHaveLength(0)
            expect(issues).toHaveLength(2)
            expect(issues[0]?.messages.join(" ")).toMatch(/not enough .* 100 available, this file sells 110/i)
        })

        it("accepts when the combined demand is within stock", () => {
            const rows = [
                row(2, { ...validRow, Quantity: "60" }),
                row(3, { ...validRow, Quantity: "40" }),
            ]
            const { valid, issues } = checkSalesRows(rows, [product({ units: 100 })])

            expect(issues).toHaveLength(0)
            expect(valid).toHaveLength(2)
        })

        it("weighs each product against its own stock, not a shared pool", () => {
            const rows = [
                row(2, { ...validRow, Product: "Cement", Quantity: "5" }),
                row(3, { ...validRow, Product: "Sand", Quantity: "5" }),
            ]
            const products = [
                product({ id: "cement", name: "Cement", units: 100 }),
                product({ id: "sand", name: "Sand", units: 3 }),
            ]
            const { valid, issues } = checkSalesRows(rows, products)

            // Only the Sand row is short; the Cement row stays valid (though the
            // import stays blocked while any issue remains).
            expect(valid).toHaveLength(1)
            expect(valid[0]?.product).toBe("Cement")
            expect(issues).toHaveLength(1)
            expect(issues[0]?.excelRow).toBe(3)
        })

        it("does not count rows with other problems toward demand", () => {
            // Row 3 has a bad quantity, so it never adds to Cement's demand and
            // row 2 stays within stock.
            const rows = [
                row(2, { ...validRow, Quantity: "100" }),
                row(3, { ...validRow, Quantity: "abc" }),
            ]
            const { valid, issues } = checkSalesRows(rows, [product({ units: 100 })])

            expect(valid).toHaveLength(1)
            expect(valid[0]?.quantity).toBe(100)
            expect(issues).toHaveLength(1)
            expect(issues[0]?.excelRow).toBe(3)
        })
    })
})
