'use client'

import ExcelJS from "exceljs"

/** One spreadsheet row, keyed by header, with the row number the user sees in Excel. */
export type RawRow = {
    excelRow: number
    values: Record<string, string>
}

export type ParseResult =
    | { ok: true; rows: RawRow[] }
    | { ok: false; reason: "unreadable" }
    | { ok: false; reason: "empty" }
    | { ok: false; reason: "header-mismatch"; expected: string[]; found: string[] }
    | { ok: false; reason: "too-many-rows"; limit: number; found: number }

/** Matches the row count the template generator writes. */
export const MAX_IMPORT_ROWS = 1000

/** A user-facing sentence for a rejected file, shared by every import form. */
export const describeParseFailure = (
    result: Extract<ParseResult, { ok: false }>,
    templateName: string,
): string => {
    switch (result.reason) {
        case "unreadable":
            return "That file could not be read as an Excel workbook."
        case "empty":
            return "The sheet has no rows to import."
        case "too-many-rows":
            return `The sheet has ${result.found} rows; the limit is ${result.limit}.`
        case "header-mismatch":
            return `This is not the ${templateName} template. Download it below and try again.`
    }
}

/**
 * Excel cells are not strings. A cell can hold a number, a Date, a formula with
 * a cached result, rich text runs, or a hyperlink object — and the same visible
 * value arrives as a different shape depending on how the user typed it. Every
 * one of them is flattened to trimmed text here so callers only handle strings.
 */
const cellText = (value: ExcelJS.CellValue): string => {
    if (value === null || value === undefined) return ""
    if (value instanceof Date) {
        // Excel dates are UTC-anchored; taking the ISO date part avoids the
        // off-by-one a local-time conversion would introduce.
        return value.toISOString().slice(0, 10)
    }
    if (typeof value === "object") {
        if ("result" in value) return cellText(value.result as ExcelJS.CellValue)
        if ("richText" in value) return value.richText.map((run) => run.text).join("").trim()
        if ("text" in value) return String(value.text).trim()
        if ("error" in value) return ""
        return ""
    }
    return String(value).trim()
}

/**
 * Reads the first worksheet, verifies it is the expected template, and returns
 * the non-empty data rows. Header comparison is case- and whitespace-insensitive
 * so a user who retyped a header is not blocked over capitalisation.
 */
export const parseWorkbook = async (file: File, expectedHeaders: string[]): Promise<ParseResult> => {
    const workbook = new ExcelJS.Workbook()

    try {
        await workbook.xlsx.load(await file.arrayBuffer())
    } catch {
        return { ok: false, reason: "unreadable" }
    }

    const sheet = workbook.worksheets[0]
    if (!sheet) return { ok: false, reason: "unreadable" }

    const headerRow = sheet.getRow(1)
    const found = expectedHeaders.map((_, i) => cellText(headerRow.getCell(i + 1).value))

    const normalise = (header: string) => header.toLowerCase().replace(/\s+/g, " ").trim()
    const headersMatch = expectedHeaders.every((header, i) => normalise(found[i] ?? "") === normalise(header))
    if (!headersMatch) return { ok: false, reason: "header-mismatch", expected: expectedHeaders, found }

    const rows: RawRow[] = []
    sheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return

        const values: Record<string, string> = {}
        let hasContent = false

        expectedHeaders.forEach((header, i) => {
            const text = cellText(row.getCell(i + 1).value)
            values[header] = text
            if (text) hasContent = true
        })

        // The template ships 1000 pre-formatted rows, nearly all of them blank.
        // Only rows the user actually filled in are data.
        if (hasContent) rows.push({ excelRow: rowNumber, values })
    })

    if (rows.length === 0) return { ok: false, reason: "empty" }
    if (rows.length > MAX_IMPORT_ROWS) {
        return { ok: false, reason: "too-many-rows", limit: MAX_IMPORT_ROWS, found: rows.length }
    }

    return { ok: true, rows }
}
