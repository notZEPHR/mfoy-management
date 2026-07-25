"use client"

import { Download } from "lucide-react"
import { Button } from "@/components/ui/button"
import ExcelJS from "exceljs"

type ColumnValidation = {
    column: number
    // "hint" attaches only a tooltip (no format, no dropdown) — for explaining an
    // optional column. "text" forces text format (e.g. to keep a phone's leading
    // zero) and may also carry a hint.
    type: "list" | "date" | "text" | "hint"
    options?: string[]
    /** Tooltip shown when the cell is selected. Date columns get a default hint. */
    prompt?: string
    /**
     * List columns only. When false the dropdown is a suggestion: Excel offers the
     * options but still accepts a typed value. Used where one column serves two
     * purposes — the Receiver dropdown offers staff for salaries yet must let an
     * expense name anyone. Defaults to true (a strict pick-list).
     */
    enforce?: boolean
}

type RoomOption = { number: string; price: number }

interface DownloadTemplateButtonProps {
    headers: string[]
    filename: string
    sheetName?: string
    validations?: ColumnValidation[]
    // booking-specific (optional, used to build room dropdown + auto formulas)
    rooms?: RoomOption[]
    roomColumn?: number      // 1-based col where room number goes
    checkInColumn?: number
    checkOutColumn?: number
    nightsColumn?: number
    amountColumn?: number
}

const DownloadTemplateButton = ({
                                    headers,
                                    filename,
                                    sheetName = "sheet1",
                                    validations = [],
                                    rooms,
                                    roomColumn,
                                    checkInColumn,
                                    checkOutColumn,
                                    nightsColumn,
                                    amountColumn,
                                }: DownloadTemplateButtonProps) => {
    const handleDownload = async () => {
        const workbook = new ExcelJS.Workbook()
        const sheet = workbook.addWorksheet(sheetName)

        // hidden lookup sheet for room → price (built ONCE, before the loop)
        let lastLookupRow = 0
        if (rooms && rooms.length > 0) {
            const lookup = workbook.addWorksheet("lookup", { state: "veryHidden" })
            lookup.addRow(["Room", "Price"])
            rooms.forEach((r) => {
                const lrow = lookup.addRow([String(r.number), r.price])
                lrow.getCell(1).numFmt = "@"               // text format
                lrow.getCell(1).value = String(r.number)   // ensure stored as string
            })
            lastLookupRow = rooms.length + 1
        }

        // views + widths first (non-destructive)
        sheet.views = [{ state: "frozen", ySplit: 1 }]
        headers.forEach((_, i) => {
            sheet.getColumn(i + 1).width = 22
        })

        // header row
        const headerRow = sheet.addRow(headers)
        headerRow.eachCell((cell) => {
            cell.font = { bold: true }
            cell.protection = { locked: true }
        })

        const colLetter = (n: number) => sheet.getColumn(n).letter
        const roomList = rooms?.map((r) => r.number).join(",") ?? ""

        // A tooltip carrier: an always-true validation that never rejects, so it
        // shows the input message on cell select without formatting or gating.
        const hintValidation = (prompt: string) => ({
            type: "custom" as const,
            allowBlank: true,
            formulae: ["TRUE"],
            showErrorMessage: false,
            showInputMessage: true,
            promptTitle: "Hint",
            prompt,
        })

        // Excel caps an inline list validation at 255 characters, and an inline list
        // is comma-delimited so an option containing a comma or quote would corrupt
        // it. Either case spills the options to a hidden sheet once, where each sits
        // in its own cell and is referenced by range. Short, plain lists stay inline.
        // Computed here so the 999-row loop below only reads the result.
        const listFormula = new Map<number, string>()
        let refsSheet: ExcelJS.Worksheet | null = null
        let refsColumn = 0
        validations.forEach(({ column, type, options }) => {
            if (type !== "list" || !options || options.length === 0) return
            const inline = `"${options.join(",")}"`
            const hasDelimiterChar = options.some((o) => o.includes(",") || o.includes('"'))
            if (inline.length <= 255 && !hasDelimiterChar) {
                listFormula.set(column, inline)
                return
            }
            if (!refsSheet) refsSheet = workbook.addWorksheet("refs", { state: "veryHidden" })
            refsColumn += 1
            const letter = refsSheet.getColumn(refsColumn).letter
            options.forEach((option, i) => {
                const cell = refsSheet!.getRow(i + 1).getCell(refsColumn)
                cell.numFmt = "@"
                cell.value = option
            })
            listFormula.set(column, `refs!$${letter}$1:$${letter}$${options.length}`)
        })

        for (let r = 2; r <= 1000; r++) {
            const row = sheet.getRow(r)

            // unlock all data cells by default
            headers.forEach((_, i) => {
                row.getCell(i + 1).protection = { locked: false }
            })

            // room dropdown
            if (rooms && roomColumn) {
                row.getCell(roomColumn).dataValidation = {
                    type: "list",
                    allowBlank: false,
                    formulae: [`"${roomList}"`],
                    showErrorMessage: true,
                    errorTitle: "Invalid room",
                    error: "Pick a room from the list",
                }
            }

            // generic list / date validations
            validations.forEach(({ column, type, options, prompt, enforce }) => {
                const cell = row.getCell(column)
                if (type === "list" && options && options.length > 0) {
                    // enforce === false makes the dropdown a suggestion: Excel offers
                    // the options but accepts a typed value that is not among them.
                    const strict = enforce !== false
                    cell.dataValidation = {
                        type: "list",
                        allowBlank: true,
                        formulae: [listFormula.get(column) ?? `"${options.join(",")}"`],
                        showErrorMessage: strict,
                        ...(strict ? { errorTitle: "Invalid value", error: "Please pick a value from the dropdown" } : {}),
                        // An explicit hint tooltip is optional for lists.
                        ...(prompt ? { showInputMessage: true, promptTitle: "Hint", prompt } : {}),
                    }
                } else if (type === "date") {
                    cell.numFmt = "yyyy-mm-dd"
                    cell.dataValidation = {
                        type: "date",
                        allowBlank: true,
                        operator: "greaterThan",
                        formulae: [new Date(2000, 0, 1)],
                        showErrorMessage: true,
                        errorTitle: "Invalid date",
                        error: "Enter a valid date (yyyy-mm-dd)",
                        // Shown the moment the cell is selected, so the format is
                        // known before anything is typed rather than after it fails.
                        showInputMessage: true,
                        promptTitle: "Date format",
                        prompt: prompt ?? "Type the date as YYYY-MM-DD, for example 2026-07-01",
                    }
                } else if (type === "text") {
                    // Text format stops Excel treating 0712345678 as a number and
                    // dropping the leading zero the moment the cell loses focus.
                    cell.numFmt = "@"
                    if (prompt) cell.dataValidation = hintValidation(prompt)
                } else if (type === "hint" && prompt) {
                    cell.dataValidation = hintValidation(prompt)
                }
            })

            // auto nights = checkout - checkin
            if (nightsColumn && checkInColumn && checkOutColumn) {
                const ci = `${colLetter(checkInColumn)}${r}`
                const co = `${colLetter(checkOutColumn)}${r}`
                const nightsCell = row.getCell(nightsColumn)
                nightsCell.value = {
                    formula: `IF(OR(${ci}="",${co}=""),"",${co}-${ci})`,
                }
                nightsCell.protection = { locked: true }
            }

            // auto amount = nights * VLOOKUP(room price)
            if (amountColumn && roomColumn && nightsColumn && lastLookupRow) {
                const roomRef = `${colLetter(roomColumn)}${r}`
                const nightsRef = `${colLetter(nightsColumn)}${r}`
                const amountCell = row.getCell(amountColumn)
                amountCell.value = {
                    formula: `IF(OR(${roomRef}="",${nightsRef}=""),"",${nightsRef}*VLOOKUP(TEXT(${roomRef},"@"),lookup!$A$2:$B$${lastLookupRow},2,FALSE))`,
                }
                amountCell.protection = { locked: true }
                amountCell.numFmt = "#,##0"
            }

            row.commit()
        }

        await sheet.protect("archispace", {
            selectLockedCells: true,
            selectUnlockedCells: true,
        })

        const buffer = await workbook.xlsx.writeBuffer()
        const blob = new Blob([buffer], {
            type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        })
        const url = URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = `${filename}.xlsx`
        a.click()
        URL.revokeObjectURL(url)
    }

    return (
        <Button
            variant="link"
            type="button"
            onClick={handleDownload}
            className="inline-flex mb-1 items-center justify-end gap-2 text-sm text-[#214079] hover:text-[#1A3260] transition-colors cursor-pointer"
        >
            <Download className="h-4 w-4" />
            Download Template
        </Button>
    )
}

export default DownloadTemplateButton