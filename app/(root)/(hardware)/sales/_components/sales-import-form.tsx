'use client'

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import Uploader from "@/components/uploader"
import DownloadTemplateButton from "@/components/download-template-button"
import { useNetwork } from "@/components/providers/network-provider"
import { useOrg } from "@/lib/context/org-context"
import { Roles } from "@/types/utils"
import { SALE_STATUS } from "@/constants/utils"
import { listInventory } from "@/lib/actions/hardware/inventory/queries"
import { parseWorkbook, describeParseFailure } from "@/lib/import/parse-workbook"
import {
    SALES_IMPORT_HEADERS,
    checkSalesRows,
    type ProductOption,
    type SalesImportRow,
    type RowIssue,
} from "@/lib/import/sales-import"
import { importSaleRows } from "@/lib/actions/hardware/sales/mutations"

// Column positions in SALES_IMPORT_HEADERS: Date(1), Product(2), Quantity(3), Status(4).
const DATE_COLUMN = 1
const PRODUCT_COLUMN = 2
const STATUS_COLUMN = 4

const MAX_FILE_BYTES = 5 * 1024 * 1024

type Stage =
    | { name: "select" }
    | { name: "preview"; valid: SalesImportRow[]; issues: RowIssue[]; total: number }

interface SalesImportFormProps {
    onImported?: () => void
}

const SalesImportForm = ({ onImported }: SalesImportFormProps) => {
    const { isOnline } = useNetwork()
    const { role, activeOrganization } = useOrg()
    const queryClient = useQueryClient()
    const orgId = activeOrganization?.id

    const { data: inventory = [], isLoading: loadingInventory } = useQuery({
        queryKey: ["inventory", orgId],
        queryFn: () => listInventory(role as Roles),
        enabled: !!orgId,
    })

    const products: ProductOption[] = inventory.map((item) => ({
        id: item.id,
        name: item.name,
        sellingPrice: item.sellingPrice,
        measurement: item.measurement,
        units: item.units,
    }))

    const [file, setFile] = useState<File | null>(null)
    const [stage, setStage] = useState<Stage>({ name: "select" })
    const [checking, setChecking] = useState(false)
    const [uploading, setUploading] = useState(false)
    // A rejected file (wrong template, unreadable, etc.). Shown on the uploader
    // chip itself, so it reads as an error rather than a ready-to-import file.
    const [fileError, setFileError] = useState<string | null>(null)

    const resetToSelect = () => {
        setFile(null)
        setStage({ name: "select" })
        setFileError(null)
    }

    const runPreview = async (selected: File) => {
        if (selected.size > MAX_FILE_BYTES) {
            const message = "That file is larger than 5 MB. Split it into smaller uploads."
            toast.error(message)
            setFileError(message)
            return
        }

        setChecking(true)
        try {
            const result = await parseWorkbook(selected, SALES_IMPORT_HEADERS)

            if (!result.ok) {
                const message = describeParseFailure(result, "sales")
                toast.error(message)
                setFileError(message)
                return
            }

            setFileError(null)
            const { valid, issues } = checkSalesRows(result.rows, products)
            setStage({ name: "preview", valid, issues, total: result.rows.length })
        } finally {
            setChecking(false)
        }
    }

    const onFileChange = (value: File | string | null) => {
        const next = value instanceof File ? value : null
        setFile(next)
        setFileError(null)
        if (next) void runPreview(next)
        else setStage({ name: "select" })
    }

    const { mutate: importRows, isPending: importing } = useMutation({
        mutationFn: async (rows: SalesImportRow[]) => importSaleRows(rows, role as Roles),
        onSuccess: (result) => {
            if (!result.ok) {
                // Failures the client could not be certain of: inventory can change
                // between preview and submit.
                if (result.reason === "unknown-products") toast.error(`No longer in inventory: ${result.names.join(", ")}. Refresh and try again.`)
                else if (result.reason === "ambiguous-products") toast.error(`These names match more than one product: ${result.names.join(", ")}.`)
                else toast.error(`Not enough stock: ${result.shortfalls.map((s) => `${s.product} (${s.available} left, ${s.requested} sold)`).join("; ")}.`)
                return
            }
            toast.success(`Imported ${result.inserted} sale${result.inserted === 1 ? "" : "s"}.`)
            queryClient.invalidateQueries({ queryKey: ["sales", orgId] })
            queryClient.invalidateQueries({ queryKey: ["inventory", orgId] })
            queryClient.invalidateQueries({ queryKey: ["activities", orgId] })
            resetToSelect()
            onImported?.()
        },
    })

    const canImport =
        stage.name === "preview" && stage.issues.length === 0 && stage.valid.length > 0 && isOnline && !importing && !checking && !uploading

    // The uploader reflects any problem: a rejected file, or a valid template
    // whose rows still need fixing.
    const rowIssues = stage.name === "preview" ? stage.issues.length : 0
    const uploaderError =
        fileError ?? (rowIssues > 0 ? (rowIssues === 1 ? "1 row needs fixing" : `${rowIssues} rows need fixing`) : null)

    return (
        <div className="max-h-[70vh] overflow-y-auto px-1 py-1">
            <div className="flex justify-end">
                <DownloadTemplateButton
                    headers={SALES_IMPORT_HEADERS}
                    filename="sales_import_template"
                    sheetName="sales"
                    validations={[
                        { column: DATE_COLUMN, type: "date" },
                        { column: PRODUCT_COLUMN, type: "list", options: products.map((p) => p.name) },
                        { column: STATUS_COLUMN, type: "list", options: SALE_STATUS.map((s) => s.value) },
                    ]}
                />
            </div>

            {products.length === 0 && !loadingInventory && (
                <p className="mt-2 text-sm text-yellow-600">
                    You have no products yet. Add inventory before importing sales.
                </p>
            )}

            <Uploader
                value={file}
                accept=".xls,.xlsx"
                description="Excel files only"
                onChange={onFileChange}
                onUploadingChange={setUploading}
                disabled={checking || importing || loadingInventory}
                error={!!uploaderError}
                errorMessage={uploaderError ?? undefined}
            />

            {checking && (
                <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                    <Spinner className="h-4 w-4" /> Checking your file...
                </p>
            )}

            {stage.name === "preview" && (
                <div className="mt-4 space-y-3">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                        <span className="font-semibold text-foreground">{stage.total} rows read</span>
                        <span className="text-ring">{stage.valid.length} ready</span>
                        {stage.issues.length > 0 && (
                            <span className="text-destructive">{stage.issues.length} need fixing</span>
                        )}
                    </div>

                    {stage.issues.length > 0 ? (
                        <>
                            <p className="text-sm text-muted-foreground">
                                Fix these rows in the sheet, then upload it again. Nothing is imported until every
                                row is valid.
                            </p>
                            <ul className="max-h-56 space-y-2 overflow-y-auto rounded-lg border border-border bg-card p-3">
                                {stage.issues.map((issue) => (
                                    <li key={issue.excelRow} className="text-sm">
                                        <span className="font-semibold text-destructive">Row {issue.excelRow}:</span>{" "}
                                        <span className="text-muted-foreground">{issue.messages.join("; ")}</span>
                                    </li>
                                ))}
                            </ul>
                        </>
                    ) : (
                        <p className="text-sm text-muted-foreground">
                            Every row looks good. Import to record {stage.valid.length} sale
                            {stage.valid.length === 1 ? "" : "s"} and deduct the stock.
                        </p>
                    )}
                </div>
            )}

            <div className="flex flex-col items-end gap-3 pt-4">
                <Button
                    type="button"
                    onClick={() => stage.name === "preview" && importRows(stage.valid)}
                    disabled={!canImport}
                    className="styled-shape w-full py-5 mt-3 bg-[#214079] hover:bg-[#1A3260] text-white font-bold text-sm transition-colors shadow-md shadow-[#214079]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-95 active:translate-y-0.5 active:shadow-sm"
                >
                    {importing ? <Spinner className="h-5 w-5" /> : "Import data"}
                </Button>
                {!isOnline && (
                    <p className="text-xs text-yellow-600 font-medium">You must be online to perform this action</p>
                )}
            </div>
        </div>
    )
}

export default SalesImportForm
