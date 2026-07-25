import { buildInventoryHeaders, checkInventoryRows, type ImportType, type SupplierOption } from "@/lib/import/inventory-import"
import type { RawRow } from "@/lib/import/parse-workbook"
import type { AttributeDef } from "@/drizzle/schema/product-type-schema"

const COLOUR: AttributeDef = { key: "colour", label: "Colour", kind: "select", options: ["Red", "Blue"] }
const SIZE: AttributeDef = { key: "size", label: "Size", kind: "text" }

const TYPE: ImportType = { id: "type1", category: "finishing", attributes: [COLOUR, SIZE] }
const SUPPLIERS: SupplierOption[] = [{ id: "s1", name: "Acme" }]

const HEADERS = buildInventoryHeaders(TYPE.attributes)

const row = (excelRow: number, values: Partial<Record<string, string>>): RawRow => ({
    excelRow,
    values: Object.fromEntries([...HEADERS.map((h) => [h, ""]), ...Object.entries(values)]),
})

const validRow = {
    Name: "Wall Paint",
    Colour: "Red",
    Size: "5L",
    Units: "20",
    Measurement: "lt",
    "Buying Price": "10000",
    "Selling Price": "15000",
    Supplier: "Acme",
}

const check = (rows: RawRow[]) => checkInventoryRows(rows, TYPE, SUPPLIERS)

describe("buildInventoryHeaders", () => {
    it("puts the type's attributes between Name and the fixed tail", () => {
        expect(HEADERS).toEqual([
            "Name", "Colour", "Size", "Units", "Measurement", "Buying Price", "Selling Price", "Supplier",
        ])
    })
})

describe("checkInventoryRows", () => {
    describe("a clean row", () => {
        it("is accepted, with attributes collected and the SKU derived", () => {
            const { valid, issues } = check([row(2, validRow)])

            expect(issues).toHaveLength(0)
            expect(valid[0]).toMatchObject({
                name: "Wall Paint",
                attributes: { colour: "Red", size: "5L" },
                units: 20,
                measurement: "lt",
                supplierName: "Acme",
            })
            expect(valid[0]?.sku).toBeTruthy()
        })

        it("accepts a select attribute case-insensitively and canonicalises it", () => {
            const { valid } = check([row(2, { ...validRow, Colour: "red" })])
            expect(valid[0]?.attributes.colour).toBe("Red")
        })

        it("accepts the measurement label as well as the value", () => {
            const { valid } = check([row(2, { ...validRow, Measurement: "Litres" })])
            expect(valid[0]?.measurement).toBe("lt")
        })

        it("leaves an optional text attribute out when blank", () => {
            const { valid, issues } = check([row(2, { ...validRow, Size: "" })])
            expect(issues).toHaveLength(0)
            expect(valid[0]?.attributes).not.toHaveProperty("size")
        })
    })

    describe("field validation", () => {
        it("rejects a select attribute value not in the options", () => {
            const { valid, issues } = check([row(2, { ...validRow, Colour: "Green" })])
            expect(valid).toHaveLength(0)
            expect(issues[0]?.messages.join(" ")).toMatch(/colour must be one of/i)
        })

        it("rejects an unknown supplier", () => {
            const { issues } = check([row(2, { ...validRow, Supplier: "Nobody" })])
            expect(issues[0]?.messages.join(" ")).toMatch(/no supplier named/i)
        })

        it("rejects non-positive prices and units", () => {
            expect(check([row(2, { ...validRow, Units: "0" })]).issues).toHaveLength(1)
            expect(check([row(2, { ...validRow, "Buying Price": "0" })]).issues).toHaveLength(1)
            expect(check([row(2, { ...validRow, "Selling Price": "x" })]).issues).toHaveLength(1)
        })
    })

    describe("within-file duplicates", () => {
        it("flags two rows that resolve to the same product (same attributes)", () => {
            const { valid, issues } = check([
                row(2, validRow),
                row(3, { ...validRow, Name: "Wall Paint" }),
            ])
            expect(valid).toHaveLength(0)
            expect(issues).toHaveLength(2)
            expect(issues[0]?.messages.join(" ")).toMatch(/same product as row/i)
        })

        it("treats rows differing by an attribute as distinct products", () => {
            const { valid, issues } = check([
                row(2, { ...validRow, Colour: "Red" }),
                row(3, { ...validRow, Colour: "Blue" }),
            ])
            expect(issues).toHaveLength(0)
            expect(valid).toHaveLength(2)
        })

        // Same type and identical attributes, different names (e.g. two cement
        // brands) are different products, not a duplicate.
        it("treats identical attributes under different names as distinct products", () => {
            const { valid, issues } = check([
                row(2, { ...validRow, Name: "Huaxing cement" }),
                row(3, { ...validRow, Name: "Dangote cement" }),
            ])
            expect(issues).toHaveLength(0)
            expect(valid).toHaveLength(2)
        })
    })

    describe("a type with no attributes", () => {
        const plainType: ImportType = { id: "t2", category: "tools", attributes: [] }
        const plainHeaders = buildInventoryHeaders(plainType.attributes)
        const plainRow: RawRow = {
            excelRow: 2,
            values: {
                Name: "Hammer", Units: "5", Measurement: "pc",
                "Buying Price": "3000", "Selling Price": "4500", Supplier: "Acme",
            },
        }

        it("has no attribute columns and still validates the fixed fields", () => {
            expect(plainHeaders).toEqual(["Name", "Units", "Measurement", "Buying Price", "Selling Price", "Supplier"])
            const { valid, issues } = checkInventoryRows([plainRow], plainType, SUPPLIERS)
            expect(issues).toHaveLength(0)
            expect(valid[0]).toMatchObject({ name: "Hammer", attributes: {} })
        })
    })
})
