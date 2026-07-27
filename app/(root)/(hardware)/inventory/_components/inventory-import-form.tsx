'use client'

import { useMemo, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem } from "@/components/ui/select"
import Uploader from "@/components/uploader"
import DownloadTemplateButton from "@/components/download-template-button"
import { useNetwork } from "@/components/providers/network-provider"
import { useOrg } from "@/lib/context/org-context"
import { Roles } from "@/types/utils"
import { MEASUREMENTS } from "@/constants/utils"
import { listProductTypes } from "@/lib/actions/hardware/product-types/queries"
import { listSuppliers } from "@/lib/actions/hardware/suppliers/queries"
import { parseWorkbook, describeParseFailure } from "@/lib/import/parse-workbook"
import {
    buildInventoryHeaders,
    checkInventoryRows,
    type ImportType,
    type SupplierOption,
    type InventoryPreviewRow,
    type InventoryImportRow,
    type RowIssue,
} from "@/lib/import/inventory-import"
import { importInventoryRows } from "@/lib/actions/hardware/inventory/mutations"

const MAX_FILE_BYTES = 5 * 1024 * 1024

type Stage =
    | { name: "select" }
    | { name: "preview"; valid: InventoryPreviewRow[]; issues: RowIssue[]; total: number }

interface InventoryImportFormProps {
    onImported?: () => void
}

const InventoryImportForm = ({ onImported }: InventoryImportFormProps) => {
    const { isOnline } = useNetwork()
    const { role, activeOrganization } = useOrg()
    const queryClient = useQueryClient()
    const orgId = activeOrganization?.id

    const { data: types = [], isLoading: loadingTypes } = useQuery({
        queryKey: ["product-types", orgId],
        queryFn: () => listProductTypes(role as Roles),
        enabled: !!orgId,
    })
    const { data: supplierList = [], isLoading: loadingSuppliers } = useQuery({
        queryKey: ["suppliers", orgId],
        queryFn: () => listSuppliers(role as Roles),
        enabled: !!orgId,
    })
    const suppliers: SupplierOption[] = supplierList.map((s) => ({ id: s.id, name: s.name }))

    const [typeId, setTypeId] = useState<string>("")
    const [recordPurchases, setRecordPurchases] = useState<boolean>(true)
    const [file, setFile] = useState<File | null>(null)
    const [stage, setStage] = useState<Stage>({ name: "select" })
    const [checking, setChecking] = useState(false)
    const [uploading, setUploading] = useState(false)
    const [fileError, setFileError] = useState<string | null>(null)

    const selectedType = useMemo(() => types.find((t) => t.id === typeId), [types, typeId])
    const importType: ImportType | null = useMemo(
        () => (selectedType
            ? { id: selectedType.id, category: selectedType.category, attributes: selectedType.attributes }
            : null),
        [selectedType],
    )
    const headers = useMemo(
        () => (importType ? buildInventoryHeaders(importType.attributes) : []),
        [importType],
    )

    const resetFile = () => {
        setFile(null)
        setStage({ name: "select" })
        setFileError(null)
    }

    // Changing the type changes the columns, so any picked file no longer applies.
    const onTypeChange = (value: string | null) => {
        setTypeId(value ?? "")
        resetFile()
    }

    const runPreview = async (selected: File) => {
        if (!importType) return
        if (selected.size > MAX_FILE_BYTES) {
            const message = "That file is larger than 5 MB. Split it into smaller uploads."
            toast.error(message)
            setFileError(message)
            return
        }

        setChecking(true)
        try {
            const result = await parseWorkbook(selected, headers)

            if (!result.ok) {
                const message = describeParseFailure(result, `${selectedType?.name ?? "inventory"} template`)
                toast.error(message)
                setFileError(message)
                return
            }

            setFileError(null)
            const { valid, issues } = checkInventoryRows(result.rows, importType, suppliers)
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
        mutationFn: async (rows: InventoryImportRow[]) => importInventoryRows(rows, typeId, recordPurchases, role as Roles),
        onSuccess: (result) => {
            if (!result.ok) {
                if (result.reason === "unknown-type") toast.error("That product type no longer exists. Refresh and try again.")
                else if (result.reason === "unknown-suppliers") toast.error(`No longer a supplier: ${result.names.join(", ")}. Refresh and try again.`)
                else toast.error(`Already in inventory: ${result.items.join("; ")}.`)
                return
            }
            toast.success(`Imported ${result.inserted} item${result.inserted === 1 ? "" : "s"}.`)
            queryClient.invalidateQueries({ queryKey: ["inventory", orgId] })
            queryClient.invalidateQueries({ queryKey: ["expenses", orgId] })
            queryClient.invalidateQueries({ queryKey: ["activities", orgId] })
            resetFile()
            onImported?.()
        },
    })

    const canImport =
        stage.name === "preview" && stage.issues.length === 0 && stage.valid.length > 0 && isOnline && !importing && !checking && !uploading

    const rowIssues = stage.name === "preview" ? stage.issues.length : 0
    const uploaderError =
        fileError ?? (rowIssues > 0 ? (rowIssues === 1 ? "1 row needs fixing" : `${rowIssues} rows need fixing`) : null)

    // Attribute columns start at 2; the fixed tail follows them.
    const attrCount = importType?.attributes.length ?? 0
    const templateValidations = importType
        ? [
              ...importType.attributes.flatMap((def, i) =>
                  def.kind === "select"
                      ? [{ column: 2 + i, type: "list" as const, options: def.options ?? [] }]
                      : [],
              ),
              { column: 3 + attrCount, type: "list" as const, options: MEASUREMENTS.map((m) => m.value) },
              { column: 6 + attrCount, type: "list" as const, options: suppliers.map((s) => s.name) },
          ]
        : []

    // Drop the derived sku; the server recomputes it.
    const toWire = (rows: InventoryPreviewRow[]): InventoryImportRow[] =>
        rows.map((r) => ({
            name: r.name,
            attributes: r.attributes,
            units: r.units,
            measurement: r.measurement,
            buyingPrice: r.buyingPrice,
            sellingPrice: r.sellingPrice,
            supplierName: r.supplierName,
        }))

    return (
        <div className="max-h-[70vh] overflow-y-auto px-1 py-1">
            <div className="mb-4">
                <label className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider">
                    Product type
                </label>
                <Select
                    items={types.map((t) => ({ label: t.name, value: t.id }))}
                    value={typeId}
                    onValueChange={onTypeChange}
                    disabled={loadingTypes || importing}
                >
                    <SelectTrigger className="cursor-pointer w-full p-5 h-13 styled-shape rounded-lg border border-border bg-background text-foreground text-sm">
                        <SelectValue placeholder="Select a product type to import" />
                    </SelectTrigger>
                    <SelectContent alignItemWithTrigger={false} className="styled-shape rounded-lg">
                        {loadingTypes ? (
                            <SelectItem disabled value="loading">Loading...</SelectItem>
                        ) : types.length === 0 ? (
                            <SelectItem disabled value="none">No product types yet</SelectItem>
                        ) : (
                            <SelectGroup>
                                {types.map((t) => (
                                    <SelectItem key={t.id} value={t.id} className="cursor-pointer">{t.name}</SelectItem>
                                ))}
                            </SelectGroup>
                        )}
                    </SelectContent>
                </Select>
                <p className="mt-1.5 text-xs text-muted-foreground">
                    Each type has its own columns, so import one type at a time.
                </p>
            </div>

            {types.length === 0 && !loadingTypes && (
                <p className="mb-3 text-sm text-yellow-600">Add a product type before importing inventory.</p>
            )}

            {importType && (
                <>
                    <div className="flex justify-end">
                        <DownloadTemplateButton
                            headers={headers}
                            filename={`${selectedType?.name ?? "inventory"}_import_template`}
                            sheetName="inventory"
                            validations={templateValidations}
                        />
                    </div>

                    <Uploader
                        value={file}
                        accept=".xls,.xlsx"
                        description="Excel files only"
                        onChange={onFileChange}
                        onUploadingChange={setUploading}
                        disabled={checking || importing || loadingSuppliers}
                        error={!!uploaderError}
                        errorMessage={uploaderError ?? undefined}
                    />

                    <label className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3">
                        <span className="text-sm">
                            <span className="font-medium text-foreground">Record as purchases</span>
                            <span className="block text-xs text-muted-foreground">
                                Adds one purchase expense per supplier. Turn off when recording existing stock.
                            </span>
                        </span>
                        <Switch checked={recordPurchases} onCheckedChange={setRecordPurchases} disabled={importing} />
                    </label>
                </>
            )}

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
                        <>
                            <p className="text-sm text-muted-foreground">
                                Every row looks good. SKUs are generated automatically:
                            </p>
                            <ul className="max-h-56 space-y-1.5 overflow-y-auto rounded-lg border border-border bg-card p-3">
                                {stage.valid.map((item, i) => (
                                    <li key={i} className="flex flex-wrap items-center gap-x-2 text-sm">
                                        <span className="font-medium text-foreground">{item.name}</span>
                                        <span className="font-mono text-xs text-muted-foreground">{item.sku}</span>
                                        <span className="text-muted-foreground">· {item.units} {item.measurement}</span>
                                    </li>
                                ))}
                            </ul>
                        </>
                    )}
                </div>
            )}

            <div className="flex flex-col items-end gap-3 pt-4">
                <Button
                    type="button"
                    onClick={() => stage.name === "preview" && importRows(toWire(stage.valid))}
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

export default InventoryImportForm
