'use client'

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem } from "@/components/ui/select"
import Uploader from "@/components/uploader"
import DownloadTemplateButton from "@/components/download-template-button"
import { useNetwork } from "@/components/providers/network-provider"
import { useOrg } from "@/lib/context/org-context"
import { Roles } from "@/types/utils"
import { PAYMENT_METHODS } from "@/constants/utils"
import { listRooms } from "@/lib/actions/lodge/rooms/queries"
import { listReceptionists } from "@/lib/actions/lodge/reception/queries"
import { parseWorkbook, describeParseFailure } from "@/lib/import/parse-workbook"
import {
    BOOKING_IMPORT_HEADERS,
    checkBookingRows,
    type RoomOption,
    type BookingPreviewRow,
    type BookingImportRow,
    type RowIssue,
} from "@/lib/import/booking-import"
import { importBookingRows } from "@/lib/actions/lodge/bookings/mutations"

// Column positions in BOOKING_IMPORT_HEADERS.
const ROOM_COLUMN = 5
const CHECK_IN_COLUMN = 6
const CHECK_OUT_COLUMN = 7
const NIGHTS_COLUMN = 8
const AMOUNT_COLUMN = 9
const PAYMENT_COLUMN = 10

const MAX_FILE_BYTES = 5 * 1024 * 1024

const statusLabel: Record<BookingPreviewRow["status"], string> = {
    reserved: "Reserved",
    "checked-in": "Checked in",
    "checked-out": "Checked out",
}

type Stage =
    | { name: "select" }
    | { name: "preview"; valid: BookingPreviewRow[]; issues: RowIssue[]; total: number }

interface BookingImportFormProps {
    onImported?: () => void
}

const BookingImportForm = ({ onImported }: BookingImportFormProps) => {
    const { isOnline } = useNetwork()
    const { role, activeOrganization } = useOrg()
    const queryClient = useQueryClient()
    const orgId = activeOrganization?.id

    const { data: roomData = [], isLoading: loadingRooms } = useQuery({
        queryKey: ["rooms", orgId],
        queryFn: () => listRooms(role as Roles),
        enabled: !!orgId,
    })

    const { data: receptionists = [] } = useQuery({
        queryKey: ["receptionists", orgId],
        queryFn: () => listReceptionists(role as Roles),
        enabled: !!orgId,
    })

    const rooms: RoomOption[] = roomData.map((r) => ({ id: r.id, number: r.number, price: Number(r.price) }))

    const [file, setFile] = useState<File | null>(null)
    const [stage, setStage] = useState<Stage>({ name: "select" })
    const [checking, setChecking] = useState(false)
    const [uploading, setUploading] = useState(false)
    const [fileError, setFileError] = useState<string | null>(null)
    // One receptionist for the whole file (one file = one shift's work). Optional:
    // blank means "not recorded", for importing history with no known receptionist.
    const [handledByStaffId, setHandledByStaffId] = useState<string>("")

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
            const result = await parseWorkbook(selected, BOOKING_IMPORT_HEADERS)

            if (!result.ok) {
                const message = describeParseFailure(result, "bookings")
                toast.error(message)
                setFileError(message)
                return
            }

            setFileError(null)
            const { valid, issues } = checkBookingRows(result.rows, rooms)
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
        mutationFn: async (rows: BookingImportRow[]) => importBookingRows(rows, role as Roles, handledByStaffId || null),
        onSuccess: (result) => {
            if (!result.ok) {
                // Rooms and existing bookings can change between preview and submit.
                if (result.reason === "unknown-rooms") toast.error(`No longer available: room ${result.numbers.join(", ")}. Refresh and try again.`)
                else toast.error(result.conflicts.join("; "))
                return
            }
            toast.success(`Imported ${result.inserted} booking${result.inserted === 1 ? "" : "s"}.`)
            queryClient.invalidateQueries({ queryKey: ["bookings", orgId] })
            queryClient.invalidateQueries({ queryKey: ["rooms", orgId] })
            queryClient.invalidateQueries({ queryKey: ["payments", orgId] })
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

    // The wire payload drops the derived preview fields (nights/amount/status);
    // the server derives them itself, so the client never sends them.
    const toWire = (rows: BookingPreviewRow[]): BookingImportRow[] =>
        rows.map((r) => ({
            guestName: r.guestName,
            guestPhone: r.guestPhone,
            from: r.from,
            to: r.to,
            roomNumber: r.roomNumber,
            checkIn: r.checkIn,
            checkOut: r.checkOut,
            paymentMethod: r.paymentMethod,
        }))

    return (
        <div className="max-h-[70vh] overflow-y-auto px-1 py-1">
            <div className="mb-4">
                <label className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider">
                    Handled by
                </label>
                <Select
                    items={receptionists.map((r) => ({ label: r.name, value: r.id }))}
                    value={handledByStaffId}
                    onValueChange={(v) => setHandledByStaffId(v ?? "")}
                    disabled={importing}
                >
                    <SelectTrigger className="cursor-pointer w-full p-5 h-13 styled-shape rounded-lg border border-border bg-background text-foreground text-sm">
                        <SelectValue placeholder="Receptionist for this file (optional)" />
                    </SelectTrigger>
                    <SelectContent alignItemWithTrigger={false} className="styled-shape rounded-lg">
                        {receptionists.length === 0 ? (
                            <SelectItem disabled value="none">No receptionists — add them in Team</SelectItem>
                        ) : (
                            <SelectGroup>
                                {receptionists.map((r) => (
                                    <SelectItem key={r.id} value={r.id} className="cursor-pointer">{r.name}</SelectItem>
                                ))}
                            </SelectGroup>
                        )}
                    </SelectContent>
                </Select>
                <p className="mt-1.5 text-xs text-muted-foreground">
                    One file is one shift&rsquo;s bookings. Leave blank for older records where the receptionist is unknown.
                </p>
            </div>

            <div className="flex justify-end">
                <DownloadTemplateButton
                    headers={BOOKING_IMPORT_HEADERS}
                    filename="bookings_import_template"
                    sheetName="bookings"
                    rooms={rooms.map((r) => ({ number: r.number, price: r.price }))}
                    roomColumn={ROOM_COLUMN}
                    checkInColumn={CHECK_IN_COLUMN}
                    checkOutColumn={CHECK_OUT_COLUMN}
                    nightsColumn={NIGHTS_COLUMN}
                    amountColumn={AMOUNT_COLUMN}
                    validations={[
                        { column: CHECK_IN_COLUMN, type: "date" },
                        { column: CHECK_OUT_COLUMN, type: "date" },
                        { column: PAYMENT_COLUMN, type: "list", options: PAYMENT_METHODS.map((m) => m.value) },
                    ]}
                />
            </div>

            {rooms.length === 0 && !loadingRooms && (
                <p className="mt-2 text-sm text-yellow-600">
                    You have no rooms yet. Add rooms before importing bookings.
                </p>
            )}

            <Uploader
                value={file}
                accept=".xls,.xlsx"
                description="Excel files only"
                onChange={onFileChange}
                onUploadingChange={setUploading}
                disabled={checking || importing || loadingRooms}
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
                        <>
                            <p className="text-sm text-muted-foreground">
                                Every row looks good. Each booking&apos;s status is set from its dates:
                            </p>
                            <ul className="max-h-56 space-y-1.5 overflow-y-auto rounded-lg border border-border bg-card p-3">
                                {stage.valid.map((b, i) => (
                                    <li key={i} className="flex flex-wrap items-center gap-x-2 text-sm">
                                        <span className="font-medium text-foreground">{b.guestName}</span>
                                        <span className="text-muted-foreground">· Room {b.roomNumber} · {b.nights} night{b.nights === 1 ? "" : "s"}</span>
                                        <span className="text-ring">→ {statusLabel[b.status]}</span>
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

export default BookingImportForm
