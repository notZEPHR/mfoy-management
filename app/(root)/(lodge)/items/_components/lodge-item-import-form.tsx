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
import { REPLACE_EVERY_OPTIONS } from "@/constants/utils"
import { parseWorkbook, describeParseFailure } from "@/lib/import/parse-workbook"
import {
    LODGE_ITEM_IMPORT_HEADERS,
    checkLodgeItemRows,
    type LodgeItemImportRow,
    type RowIssue,
} from "@/lib/import/lodge-item-import"
import { importItemRows } from "@/lib/actions/lodge/items/mutations"

const MAX_FILE_BYTES = 5 * 1024 * 1024

type Stage =
    | { name: "select" }
    | { name: "preview"; valid: LodgeItemImportRow[]; issues: RowIssue[]; total: number }

interface LodgeItemImportFormProps {
    onImported?: () => void
}

const LodgeItemImportForm = ({ onImported }: LodgeItemImportFormProps) => {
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

    const runPreview = async (selected: File) => {
        if (selected.size > MAX_FILE_BYTES) {
            const message = "That file is larger than 5 MB. Split it into smaller uploads."
            toast.error(message)
            setFileError(message)
            return
        }

        setChecking(true)
        try {
            const result = await parseWorkbook(selected, LODGE_ITEM_IMPORT_HEADERS)

            if (!result.ok) {
                const message = describeParseFailure(result, "items")
                toast.error(message)
                setFileError(message)
                return
            }

            setFileError(null)
            const { valid, issues } = checkLodgeItemRows(result.rows)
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
        mutationFn: async (rows: LodgeItemImportRow[]) => importItemRows(rows, role as Roles),
        onSuccess: (result) => {
            if (!result.ok) {
                // The only expected server-side failure: a name already held by a
                // live item that the file could not have known about.
                toast.error(`Already in your items: ${result.names.join(", ")}. Remove these rows and re-upload.`)
                return
            }
            toast.success(`Imported ${result.inserted} item${result.inserted === 1 ? "" : "s"}.`)
            queryClient.invalidateQueries({ queryKey: ["items", orgId] })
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
                    headers={LODGE_ITEM_IMPORT_HEADERS}
                    filename="items_import_template"
                    sheetName="items"
                    validations={[
                        {
                            column: 3,
                            type: "hint",
                            prompt: "Optional. The stock level at or below which you want a low-stock reminder (e.g. 5). Leave blank for no reminder.",
                        },
                        {
                            column: 4,
                            type: "hint",
                            prompt: "Optional. How many units one guest check-in uses up (e.g. 2), used to project when you'll run out. Leave blank if not tracked.",
                        },
                        {
                            column: 5,
                            type: "list",
                            options: REPLACE_EVERY_OPTIONS.map((o) => o.label),
                            prompt: "Optional. How often these need replacing, to get a reminder before they're due. Leave blank for no replacement reminder.",
                        },
                        {
                            column: 6,
                            type: "date",
                            prompt: "Optional. When these were last replaced, as YYYY-MM-DD. Only used with Replace Every. Leave blank to start the cycle today.",
                        },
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
                            Every row looks good. Import to add {stage.valid.length} item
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

export default LodgeItemImportForm
