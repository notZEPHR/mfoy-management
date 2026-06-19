"use client"

import { Download } from "lucide-react"
import { Button } from "@/components/ui/button"
import ExcelJS from "exceljs"

interface ExportButtonProps {
    headers: string[]
    rows: (string | number | Date)[][]
    filename: string
    sheetName?: string
}

const ExportButton = ({ headers, rows, filename, sheetName = "sheet1" }: ExportButtonProps) => {
    const handleExport = async () => {
        const workbook = new ExcelJS.Workbook()
        const sheet = workbook.addWorksheet(sheetName)

        // Header row
        const headerRow = sheet.addRow(headers)
        headerRow.eachCell((cell) => {
            cell.font = { bold: true }
        })

        // Data rows
        rows.forEach(row => sheet.addRow(row))

        sheet.views = [{ state: "frozen", ySplit: 1 }]
        sheet.columns = headers.map(() => ({ width: 22 }))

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
            type="button"
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground styled-shape rounded-lg text-sm font-bold transition-colors cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm"
        >
            <Download className="h-4 w-4" />
            Export
        </Button>
    )
}

export default ExportButton