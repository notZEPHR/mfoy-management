'use client'

import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import Uploader from "@/components/uploader"
import DownloadTemplateButton from "@/components/download-template-button"
import { useNetwork } from "@/components/providers/network-provider"
import { useOrg } from "@/lib/context/org-context"
import { Roles } from "@/types/utils"
import { COUNTRIES, SUPPLIER_STATUS } from "@/constants/utils"
import { parseWorkbook, describeParseFailure } from "@/lib/import/parse-workbook"
import {
    SUPPLIER_IMPORT_HEADERS,
    checkSupplierRows,
    type SupplierImportRow,
    type RowIssue,
} from "@/lib/import/supplier-import"
import { importSupplierRows } from "@/lib/actions/hardware/suppliers/mutations"

// Column positions in SUPPLIER_IMPORT_HEADERS. Country/Status become dropdowns
// so enums cannot be free-typed; Phone becomes text so Excel keeps the leading
// zero on 0712345678 instead of storing it as the number 712345678.
const PHONE_COLUMN = 3
const COUNTRY_COLUMN = 6
const STATUS_COLUMN = 7

const MAX_FILE_BYTES = 5 * 1024 * 1024

type Stage =
    | { name: "select" }
    | { name: "preview"; valid: SupplierImportRow[]; issues: RowIssue[]; total: number }

interface SupplierImportFormProps {
    onImported?: () => void
}

const SupplierImportForm = ({ onImported }: SupplierImportFormProps) => {
    const { isOnline } = useNetwork()
    const { role, activeOrganization } = useOrg()
    const queryClient = useQueryClient()
    const orgId = activeOrganization?.id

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

    // Parsing and validation run in the browser: the user sees every problem and
    // fixes the sheet before a single row reaches the server.
    const runPreview = async (selected: File) => {
        if (selected.size > MAX_FILE_BYTES) {
            const message = "That file is larger than 5 MB. Split it into smaller uploads."
            toast.error(message)
            setFileError(message)
            return
        }

        setChecking(true)
        try {
            const result = await parseWorkbook(selected, SUPPLIER_IMPORT_HEADERS)

            if (!result.ok) {
                const message = describeParseFailure(result, "suppliers")
                toast.error(message)
                setFileError(message)
                return
            }

            setFileError(null)
            const { valid, issues } = checkSupplierRows(result.rows)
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
        mutationFn: async (rows: SupplierImportRow[]) => importSupplierRows(rows, role as Roles),
        onSuccess: (result) => {
            if (!result.ok) {
                // The only expected server-side failure: an email already held by a
                // supplier in this org that the file could not have known about.
                toast.error(`Already in your suppliers: ${result.emails.join(", ")}. Remove these rows and re-upload.`)
                return
            }
            toast.success(`Imported ${result.inserted} supplier${result.inserted === 1 ? "" : "s"}.`)
            queryClient.invalidateQueries({ queryKey: ["suppliers", orgId] })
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
                    headers={SUPPLIER_IMPORT_HEADERS}
                    filename="suppliers_import_template"
                    sheetName="suppliers"
                    validations={[
                        { column: PHONE_COLUMN, type: "text" },
                        { column: COUNTRY_COLUMN, type: "list", options: COUNTRIES.map((c) => c.value) },
                        { column: STATUS_COLUMN, type: "list", options: SUPPLIER_STATUS.map((s) => s.value) },
                    ]}
                />
            </div>

            <Uploader
                value={file}
                accept=".xls,.xlsx"
                description="Excel files only"
                onChange={onFileChange}
                onUploadingChange={setUploading}
                disabled={checking || importing}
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
                            {/* Nothing is imported while any row is invalid, so the whole
                                point of this list is to name every problem at once. */}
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
                            Every row looks good. Import to add {stage.valid.length} supplier
                            {stage.valid.length === 1 ? "" : "s"}.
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

export default SupplierImportForm
