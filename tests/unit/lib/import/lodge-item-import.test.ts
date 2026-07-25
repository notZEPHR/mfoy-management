import { checkLodgeItemRows } from "@/lib/import/lodge-item-import"
import type { RawRow } from "@/lib/import/parse-workbook"

const row = (excelRow: number, values: Partial<Record<string, string>>): RawRow => ({
    excelRow,
    values: {
        "Item Name": "",
        "Units": "",
        "Reminder Level": "",
        "Units Per Check-in": "",
        "Replace Every": "",
        "Last Replaced": "",
        ...values,
    },
})

const validRow = { "Item Name": "Bath towel", "Units": "40", "Reminder Level": "5", "Units Per Check-in": "2" }

describe("checkLodgeItemRows", () => {
    describe("a clean row", () => {
        it("is accepted and normalised", () => {
            const { valid, issues } = checkLodgeItemRows([row(2, validRow)])

            expect(issues).toHaveLength(0)
            expect(valid).toEqual([
                {
                    name: "Bath towel",
                    units: 40,
                    reorderThreshold: 5,
                    perCheckInUnits: 2,
                    replaceEveryDays: null,
                    lastReplacedAt: null,
                },
            ])
        })

        it("treats the optional columns as null when blank", () => {
            const { valid, issues } = checkLodgeItemRows([
                row(2, { "Item Name": "Soap bar", "Units": "100" }),
            ])
            expect(issues).toHaveLength(0)
            expect(valid[0]).toMatchObject({
                reorderThreshold: null,
                perCheckInUnits: null,
                replaceEveryDays: null,
                lastReplacedAt: null,
            })
        })

        it("accepts a reminder level of zero", () => {
            const { valid, issues } = checkLodgeItemRows([row(2, { ...validRow, "Reminder Level": "0" })])
            expect(issues).toHaveLength(0)
            expect(valid[0]?.reorderThreshold).toBe(0)
        })
    })

    describe("required fields", () => {
        it("rejects a missing name", () => {
            const { valid, issues } = checkLodgeItemRows([row(2, { ...validRow, "Item Name": "" })])
            expect(valid).toHaveLength(0)
            expect(issues[0]?.messages.join(" ")).toMatch(/name/i)
        })

        it("rejects zero or non-numeric units", () => {
            expect(checkLodgeItemRows([row(2, { ...validRow, "Units": "0" })]).issues).toHaveLength(1)
            expect(checkLodgeItemRows([row(2, { ...validRow, "Units": "lots" })]).issues).toHaveLength(1)
        })

        it("rejects a fractional unit count", () => {
            const { issues } = checkLodgeItemRows([row(2, { ...validRow, "Units": "3.5" })])
            expect(issues[0]?.messages.join(" ")).toMatch(/whole number/i)
        })
    })

    describe("optional fields when filled", () => {
        it("rejects a negative reminder level", () => {
            const { issues } = checkLodgeItemRows([row(2, { ...validRow, "Reminder Level": "-1" })])
            expect(issues[0]?.messages.join(" ")).toMatch(/reminder level/i)
        })

        it("rejects a zero or negative per-check-in figure", () => {
            expect(checkLodgeItemRows([row(2, { ...validRow, "Units Per Check-in": "0" })]).issues).toHaveLength(1)
        })

        it("rejects non-numeric optional values", () => {
            const { issues } = checkLodgeItemRows([row(2, { ...validRow, "Reminder Level": "abc" })])
            expect(issues[0]?.messages.join(" ")).toMatch(/reminder level/i)
        })
    })

    describe("rotation (Replace Every / Last Replaced)", () => {
        it("maps a month label to its day value", () => {
            const { valid, issues } = checkLodgeItemRows([
                row(2, { ...validRow, "Replace Every": "6 Months", "Last Replaced": "2026-07-01" }),
            ])
            expect(issues).toHaveLength(0)
            expect(valid[0]).toMatchObject({ replaceEveryDays: 180, lastReplacedAt: "2026-07-01" })
        })

        it("accepts the raw day value too, case-insensitively on labels", () => {
            expect(checkLodgeItemRows([row(2, { ...validRow, "Replace Every": "90" })]).valid[0]?.replaceEveryDays).toBe(90)
            expect(checkLodgeItemRows([row(2, { ...validRow, "Replace Every": "12 months" })]).valid[0]?.replaceEveryDays).toBe(365)
        })

        it("allows a cycle with no date — the anchor defaults to today server-side", () => {
            const { valid, issues } = checkLodgeItemRows([row(2, { ...validRow, "Replace Every": "3 Months" })])
            expect(issues).toHaveLength(0)
            expect(valid[0]).toMatchObject({ replaceEveryDays: 90, lastReplacedAt: null })
        })

        it("rejects a period that is not one of the options", () => {
            const { issues } = checkLodgeItemRows([row(2, { ...validRow, "Replace Every": "45 days" })])
            expect(issues[0]?.messages.join(" ")).toMatch(/replace every must be/i)
        })

        it("rejects an invalid Last Replaced date", () => {
            const { issues } = checkLodgeItemRows([
                row(2, { ...validRow, "Replace Every": "3 Months", "Last Replaced": "nope" }),
            ])
            expect(issues[0]?.messages.join(" ")).toMatch(/last replaced is not a valid date/i)
        })

        it("rejects a Last Replaced date with no Replace Every to anchor", () => {
            const { valid, issues } = checkLodgeItemRows([
                row(2, { ...validRow, "Last Replaced": "2026-07-01" }),
            ])
            expect(valid).toHaveLength(0)
            expect(issues[0]?.messages.join(" ")).toMatch(/only applies when replace every is set/i)
        })
    })

    describe("duplicate names within the file", () => {
        it("flags both rows and names the other's line number", () => {
            const { valid, issues } = checkLodgeItemRows([
                row(2, { ...validRow, "Item Name": "Pillow" }),
                row(6, { ...validRow, "Item Name": "Pillow" }),
            ])

            expect(valid).toHaveLength(0)
            expect(issues).toHaveLength(2)
            expect(issues.find((i) => i.excelRow === 2)?.messages.join(" ")).toMatch(/row 6/)
            expect(issues.find((i) => i.excelRow === 6)?.messages.join(" ")).toMatch(/row 2/)
        })

        it("treats names differing only in case as the same", () => {
            const { issues } = checkLodgeItemRows([
                row(2, { ...validRow, "Item Name": "Blanket" }),
                row(3, { ...validRow, "Item Name": "blanket" }),
            ])
            expect(issues).toHaveLength(2)
        })
    })

    it("still returns good rows in valid so a partial count can be shown", () => {
        const { valid, issues } = checkLodgeItemRows([
            row(2, validRow),
            row(3, { ...validRow, "Item Name": "X", "Units": "-4" }),
        ])
        expect(valid).toHaveLength(1)
        expect(issues).toHaveLength(1)
    })
})
