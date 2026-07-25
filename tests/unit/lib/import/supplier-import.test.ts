import { checkSupplierRows } from "@/lib/import/supplier-import"
import type { RawRow } from "@/lib/import/parse-workbook"

/** Builds a RawRow from a partial set of columns; unset columns are blank. */
const row = (excelRow: number, values: Partial<Record<string, string>>): RawRow => ({
    excelRow,
    values: {
        "Supplier Name": "",
        "Contact Person": "",
        "Phone": "",
        "Email": "",
        "Region": "",
        "Country": "",
        "Status": "",
        ...values,
    },
})

const validValues = {
    "Supplier Name": "Acme Cement",
    "Contact Person": "Jane Doe",
    "Phone": "0712345678",
    "Email": "jane@acme.co",
    "Region": "Dar es Salaam",
    "Country": "TZ",
    "Status": "active",
}

describe("checkSupplierRows", () => {
    describe("a clean row", () => {
        it("is accepted and carries no issues", () => {
            const { valid, issues } = checkSupplierRows([row(2, validValues)])

            expect(issues).toHaveLength(0)
            expect(valid).toEqual([
                {
                    name: "Acme Cement",
                    contact: "Jane Doe",
                    phone: "0712345678",
                    email: "jane@acme.co",
                    region: "Dar es Salaam",
                    country: "TZ",
                    status: "active",
                },
            ])
        })

        it("accepts the country and status labels, not only the stored codes", () => {
            const { valid, issues } = checkSupplierRows([
                row(2, { ...validValues, Country: "Tanzania", Status: "Active" }),
            ])

            expect(issues).toHaveLength(0)
            expect(valid[0]).toMatchObject({ country: "TZ", status: "active" })
        })

        it("matches enum labels case-insensitively", () => {
            const { valid } = checkSupplierRows([row(2, { ...validValues, Country: "kenya" })])
            expect(valid[0]?.country).toBe("KE")
        })

        it("defaults a blank status to active", () => {
            const { valid, issues } = checkSupplierRows([row(2, { ...validValues, Status: "" })])
            expect(issues).toHaveLength(0)
            expect(valid[0]?.status).toBe("active")
        })
    })

    describe("phone", () => {
        it("stores a valid local number as typed", () => {
            const { valid } = checkSupplierRows([row(2, { ...validValues, Phone: "0745123456" })])
            expect(valid[0]?.phone).toBe("0745123456")
        })

        it("recovers a leading zero Excel stripped to a 9-digit number", () => {
            // 0745123456 stored by Excel as the number 745123456.
            const { valid, issues } = checkSupplierRows([row(2, { ...validValues, Phone: "745123456" })])
            expect(issues).toHaveLength(0)
            expect(valid[0]?.phone).toBe("0745123456")
        })

        it("normalises an international number to local form", () => {
            const { valid } = checkSupplierRows([row(2, { ...validValues, Phone: "255745123456" })])
            expect(valid[0]?.phone).toBe("0745123456")
        })

        it("accepts spaces and hyphens", () => {
            const { valid } = checkSupplierRows([row(2, { ...validValues, Phone: "0745-123-456" })])
            expect(valid[0]?.phone).toBe("0745123456")
        })

        it("rejects a phone containing letters", () => {
            const { valid, issues } = checkSupplierRows([row(2, { ...validValues, Phone: "0745ABC456" })])
            expect(valid).toHaveLength(0)
            expect(issues[0]?.messages.join(" ")).toMatch(/phone/i)
        })

        it("rejects a number that is too short", () => {
            const { issues } = checkSupplierRows([row(2, { ...validValues, Phone: "0745" })])
            expect(issues[0]?.messages.join(" ")).toMatch(/phone/i)
        })

        it("treats a blank phone as null, not an error", () => {
            const { valid, issues } = checkSupplierRows([row(2, { ...validValues, Phone: "" })])
            expect(issues).toHaveLength(0)
            expect(valid[0]?.phone).toBeNull()
        })
    })

    describe("optional columns", () => {
        it("stores blank contact, phone and email as null, not empty string", () => {
            const { valid } = checkSupplierRows([
                row(2, { "Supplier Name": "Solo", Region: "Arusha", Country: "TZ", Status: "active" }),
            ])

            expect(valid[0]).toMatchObject({ contact: null, phone: null, email: null })
        })

        it("allows any number of blank-email rows without flagging a duplicate", () => {
            const { valid, issues } = checkSupplierRows([
                row(2, { "Supplier Name": "One", Region: "Arusha", Country: "TZ" }),
                row(3, { "Supplier Name": "Two", Region: "Mwanza", Country: "TZ" }),
            ])

            expect(issues).toHaveLength(0)
            expect(valid).toHaveLength(2)
        })
    })

    describe("invalid rows", () => {
        it("rejects a missing name", () => {
            const { valid, issues } = checkSupplierRows([row(2, { ...validValues, "Supplier Name": "" })])

            expect(valid).toHaveLength(0)
            expect(issues[0]?.excelRow).toBe(2)
            expect(issues[0]?.messages.join(" ")).toMatch(/name/i)
        })

        it("rejects an unknown country", () => {
            const { issues } = checkSupplierRows([row(2, { ...validValues, Country: "Wakanda" })])
            expect(issues[0]?.messages.join(" ")).toMatch(/country/i)
        })

        it("rejects a malformed email", () => {
            const { issues } = checkSupplierRows([row(2, { ...validValues, Email: "not-an-email" })])
            expect(issues[0]?.messages.join(" ")).toMatch(/email/i)
        })

        it("reports several problems on one row together", () => {
            const { issues } = checkSupplierRows([
                row(4, { "Supplier Name": "", Region: "", Country: "TZ", Status: "active" }),
            ])

            expect(issues).toHaveLength(1)
            expect(issues[0]?.messages.length).toBeGreaterThanOrEqual(2)
        })
    })

    describe("duplicate emails within the file", () => {
        it("flags both rows and names the other's line number", () => {
            const { valid, issues } = checkSupplierRows([
                row(2, { ...validValues, "Supplier Name": "First", Email: "same@acme.co" }),
                row(5, { ...validValues, "Supplier Name": "Second", Email: "same@acme.co" }),
            ])

            expect(valid).toHaveLength(0)
            expect(issues).toHaveLength(2)
            expect(issues.find((i) => i.excelRow === 2)?.messages.join(" ")).toMatch(/row 5/)
            expect(issues.find((i) => i.excelRow === 5)?.messages.join(" ")).toMatch(/row 2/)
        })

        it("treats emails that differ only in case as the same", () => {
            const { issues } = checkSupplierRows([
                row(2, { ...validValues, Email: "Dupe@Acme.co" }),
                row(3, { ...validValues, Email: "dupe@acme.co" }),
            ])

            expect(issues).toHaveLength(2)
        })
    })

    describe("all-or-nothing framing", () => {
        // The valid list is only meant to be imported when issues is empty; this
        // pins that one bad row leaves good rows parsed but unshipped alongside it.
        it("still returns the good rows in valid so a partial count can be shown", () => {
            const { valid, issues } = checkSupplierRows([
                row(2, validValues),
                row(3, { ...validValues, Email: "broken" }),
            ])

            expect(valid).toHaveLength(1)
            expect(issues).toHaveLength(1)
        })
    })
})
