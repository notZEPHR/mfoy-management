"use client"

import { Download } from "lucide-react"
import { Button } from "@/components/ui/button"
import ExcelJS from "exceljs"

type ColumnValidation = {
    column: number
    type: "list" | "date"
    options?: string[]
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
            validations.forEach(({ column, type, options }) => {
                const cell = row.getCell(column)
                if (type === "list" && options) {
                    cell.dataValidation = {
                        type: "list",
                        allowBlank: false,
                        formulae: [`"${options.join(",")}"`],
                        showErrorMessage: true,
                        errorTitle: "Invalid value",
                        error: "Please pick a value from the dropdown",
                    }
                } else if (type === "date") {
                    cell.numFmt = "yyyy-mm-dd"
                    cell.dataValidation = {
                        type: "date",
                        allowBlank: false,
                        operator: "greaterThan",
                        formulae: [new Date(2000, 0, 1)],
                        showErrorMessage: true,
                        errorTitle: "Invalid date",
                        error: "Enter a valid date (yyyy-mm-dd)",
                    }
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