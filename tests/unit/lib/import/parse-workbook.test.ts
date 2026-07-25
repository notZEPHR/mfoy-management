import ExcelJS from "exceljs"
import { parseWorkbook, MAX_IMPORT_ROWS } from "@/lib/import/parse-workbook"

const HEADERS = ["Supplier Name", "Region", "Country"]

// jsdom's Blob.arrayBuffer() cannot read a Node Buffer-backed File, though real
// browsers can. Attaching the known ArrayBuffer keeps the test exercising the
// actual parseWorkbook logic (exceljs load, header check, row extraction).
const withArrayBuffer = (file: File, buffer: ArrayBuffer): File => {
    Object.defineProperty(file, "arrayBuffer", { value: async () => buffer })
    return file
}

const toArrayBuffer = (buffer: ExcelJS.Buffer): ArrayBuffer => {
    const view = new Uint8Array(buffer as unknown as ArrayBufferLike)
    return view.buffer.slice(view.byteOffset, view.byteOffset + view.byteLength) as ArrayBuffer
}

/** Builds a real .xlsx File from a header row plus data rows. */
const makeFile = async (headers: string[], dataRows: unknown[][]): Promise<File> => {
    const workbook = new ExcelJS.Workbook()
    const sheet = workbook.addWorksheet("suppliers")
    sheet.addRow(headers)
    dataRows.forEach((row) => sheet.addRow(row))
    const buffer = await workbook.xlsx.writeBuffer()
    const file = new File([buffer], "test.xlsx", {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    })
    return withArrayBuffer(file, toArrayBuffer(buffer))
}

describe("parseWorkbook", () => {
    it("reads the filled rows and keys them by header", async () => {
        const file = await makeFile(HEADERS, [
            ["Acme", "Dar", "TZ"],
            ["Beta", "Arusha", "KE"],
        ])

        const result = await parseWorkbook(file, HEADERS)

        expect(result).toEqual({
            ok: true,
            rows: [
                { excelRow: 2, values: { "Supplier Name": "Acme", Region: "Dar", Country: "TZ" } },
                { excelRow: 3, values: { "Supplier Name": "Beta", Region: "Arusha", Country: "KE" } },
            ],
        })
    })

    it("carries the true Excel row number, so gaps do not shift it", async () => {
        // Row 2 left entirely blank; the first real supplier is on sheet row 3.
        const file = await makeFile(HEADERS, [
            ["", "", ""],
            ["Gamma", "Mwanza", "TZ"],
        ])

        const result = await parseWorkbook(file, HEADERS)
        expect(result.ok && result.rows).toEqual([
            { excelRow: 3, values: { "Supplier Name": "Gamma", Region: "Mwanza", Country: "TZ" } },
        ])
    })

    it("accepts a header row that differs only in case or spacing", async () => {
        const file = await makeFile(["supplier name", "  Region ", "COUNTRY"], [["Acme", "Dar", "TZ"]])

        const result = await parseWorkbook(file, HEADERS)
        expect(result.ok).toBe(true)
    })

    it("flattens numeric cells to text", async () => {
        const file = await makeFile(["Supplier Name", "Region", "Phone"], [["Acme", "Dar", 712345678]])

        const result = await parseWorkbook(file, ["Supplier Name", "Region", "Phone"])
        expect(result.ok && result.rows[0]?.values["Phone"]).toBe("712345678")
    })

    it("rejects the wrong template with a header mismatch", async () => {
        const file = await makeFile(["Date", "Product", "Quantity"], [["2026-01-01", "Cement", "5"]])

        const result = await parseWorkbook(file, HEADERS)
        expect(result).toMatchObject({ ok: false, reason: "header-mismatch" })
    })

    it("rejects a sheet with headers but no data rows", async () => {
        const file = await makeFile(HEADERS, [])

        const result = await parseWorkbook(file, HEADERS)
        expect(result).toMatchObject({ ok: false, reason: "empty" })
    })

    it("rejects a file that is not a workbook at all", async () => {
        const bytes = Uint8Array.from("this is not excel", (c) => c.charCodeAt(0))
        const file = withArrayBuffer(
            new File([bytes], "notes.txt", { type: "text/plain" }),
            bytes.buffer.slice(0, bytes.byteLength) as ArrayBuffer
        )

        const result = await parseWorkbook(file, HEADERS)
        expect(result).toMatchObject({ ok: false, reason: "unreadable" })
    })

    it("rejects a sheet over the row cap", async () => {
        const rows = Array.from({ length: MAX_IMPORT_ROWS + 1 }, (_, i) => [`S${i}`, "Dar", "TZ"])
        const file = await makeFile(HEADERS, rows)

        const result = await parseWorkbook(file, HEADERS)
        expect(result).toMatchObject({ ok: false, reason: "too-many-rows", limit: MAX_IMPORT_ROWS })
    })
})
