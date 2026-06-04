"use client"

import { Download } from "lucide-react"
import { Button } from "@/components/ui/button"
import ExcelJS from "exceljs"

interface DownloadTemplateButtonProps {
    headers: string[]
    filename: string
    sheetName?: string
}

const DownloadTemplateButton = ({ headers, filename, sheetName = "sheet1" }: DownloadTemplateButtonProps) => {
    const handleDownload = async () => {
        const workbook = new ExcelJS.Workbook()
        const sheet = workbook.addWorksheet(sheetName)

        // Add and style header row
        const headerRow = sheet.addRow(headers)
        headerRow.eachCell((cell) => {
            cell.font = { bold: true }
            cell.protection = { locked: true }
        })

        for (let rowIndex = 2; rowIndex <= 1000; rowIndex++) {
            const row = sheet.getRow(rowIndex)
            headers.forEach((_, colIndex) => {
                const cell = row.getCell(colIndex + 1)
                cell.protection = { locked: false }
            })
            row.commit()
        }

        sheet.views = [{ state: "frozen", ySplit: 1 }]
        sheet.columns = headers.map(() => ({ width: 22 }))

        await sheet.protect("nexus", {
            selectLockedCells: true,
            selectUnlockedCells: true,
        })

        // Write and trigger download
        const buffer = await workbook.xlsx.writeBuffer()
        const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" })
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
            className="inline-flex mb-1 items-center justify-end gap-2 text-sm text-[#C4A84C] hover:text-[#B89840] transition-colors cursor-pointer"
        >
            <Download className="h-4 w-4" />
            Download Template
        </Button>
    )
}

export default DownloadTemplateButton