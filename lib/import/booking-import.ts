import z from "zod"
import { PAYMENT_METHODS } from "@/constants/utils"
import { toLocalPhone, deriveBookingStatus, nightsBetween } from "@/lib/utils"
import type { RawRow } from "@/lib/import/parse-workbook"

// Nights and Amount stay in the template as auto-computed columns the user can
// see, but the server recomputes both, so they are not read here. Status is
// derived from the dates, so there is no Status column at all.
export const BOOKING_IMPORT_HEADERS = [
    "Guest",
    "Phone",
    "From",
    "To",
    "Room",
    "Check In",
    "Check Out",
    "Nights",
    "Amount",
    "Payment Method",
]

/** The room facts the client needs to resolve a room and preview the amount. */
export type RoomOption = {
    id: string
    number: string
    price: number
}

/**
 * The wire payload. The room travels as its number, re-resolved on the server;
 * nights, amount and status are all derived server-side, so none of them are
 * here — the client cannot set a price or a status.
 */
export const BookingImportRowSchema = z.object({
    guestName: z.string().min(2, "Guest name must be at least 2 characters"),
    guestPhone: z.string().min(1, "Phone is required"),
    from: z.string().min(1, "From is required"),
    to: z.string().min(1, "To is required"),
    roomNumber: z.string().min(1, "Room is required"),
    checkIn: z.string().refine((v) => !Number.isNaN(Date.parse(v)), "Check In is not a valid date"),
    checkOut: z.string().refine((v) => !Number.isNaN(Date.parse(v)), "Check Out is not a valid date"),
    paymentMethod: z.enum(["cash", "bank", "mobile"], { message: "Payment Method must be Cash, Bank or Mobile" }),
})

export type BookingImportRow = z.infer<typeof BookingImportRowSchema>

/** A preview row: the validated data plus the fields derived for display. */
export type BookingPreviewRow = BookingImportRow & {
    nights: number
    amount: number
    status: "reserved" | "checked-in" | "checked-out"
}

export type RowIssue = {
    excelRow: number
    messages: string[]
}

export type BookingRowsCheck = {
    valid: BookingPreviewRow[]
    issues: RowIssue[]
}

const toIsoDate = (input: string): string => {
    const text = input.trim()
    if (!text) return ""
    const parsed = Date.parse(text)
    if (Number.isNaN(parsed)) return ""
    return new Date(parsed).toISOString().slice(0, 10)
}

const toPaymentMethod = (input: string): string => {
    const needle = input.trim().toLowerCase()
    if (!needle) return ""
    const match = PAYMENT_METHODS.find((m) => m.value === needle || m.label.toLowerCase() === needle)
    return match?.value ?? input.trim()
}

/** Two date ranges overlap when each starts before the other ends. */
const overlaps = (aIn: string, aOut: string, bIn: string, bOut: string): boolean =>
    Date.parse(aIn) < Date.parse(bOut) && Date.parse(bIn) < Date.parse(aOut)

/**
 * Validates every row and reports all problems at once. Room number is unique
 * per organisation, so resolution is unambiguous; the server re-resolves it and
 * recomputes nights/amount/status. Overlapping stays for the same room within
 * the file are caught here; the server also checks against existing bookings.
 */
export const checkBookingRows = (rows: RawRow[], rooms: RoomOption[], now: Date = new Date()): BookingRowsCheck => {
    const byNumber = new Map<string, RoomOption>()
    rooms.forEach((room) => byNumber.set(room.number.trim().toLowerCase(), room))

    type Pending = { row: RawRow; parsed: BookingPreviewRow | null; messages: string[]; roomKey: string | null }
    const pending: Pending[] = []

    rows.forEach((row) => {
        const phoneRaw = (row.values["Phone"] ?? "").trim()
        const phone = phoneRaw === "" ? "" : (toLocalPhone(phoneRaw) ?? "")

        const checkIn = toIsoDate(row.values["Check In"] ?? "")
        const checkOut = toIsoDate(row.values["Check Out"] ?? "")

        const candidate = {
            guestName: (row.values["Guest"] ?? "").trim(),
            guestPhone: phone,
            from: (row.values["From"] ?? "").trim(),
            to: (row.values["To"] ?? "").trim(),
            roomNumber: (row.values["Room"] ?? "").trim(),
            checkIn,
            checkOut,
            paymentMethod: toPaymentMethod(row.values["Payment Method"] ?? ""),
        }

        const parsed = BookingImportRowSchema.safeParse(candidate)
        const messages = parsed.success ? [] : parsed.error.issues.map((i) => i.message)

        if (phoneRaw !== "" && phone === "") messages.push("Phone is not a valid number (e.g. 0712345678)")
        if (checkIn && checkOut && Date.parse(checkOut) <= Date.parse(checkIn)) {
            messages.push("Check Out must be after Check In")
        }

        const roomKey = candidate.roomNumber ? candidate.roomNumber.toLowerCase() : null
        const room = roomKey ? byNumber.get(roomKey) : undefined
        if (candidate.roomNumber && !room) {
            messages.push(`No room numbered "${candidate.roomNumber}" exists`)
        }

        let preview: BookingPreviewRow | null = null
        if (parsed.success && room && messages.length === 0) {
            const nights = nightsBetween(checkIn, checkOut)
            preview = {
                ...parsed.data,
                nights,
                amount: nights * room.price,
                status: deriveBookingStatus(checkIn, checkOut, now),
            }
        }

        pending.push({ row, parsed: preview, messages, roomKey: room ? roomKey : null })
    })

    // Second pass: flag stays that overlap another row for the same room. Both
    // rows are named, since the file cannot be imported in part.
    pending.forEach((a, i) => {
        if (!a.parsed || !a.roomKey) return
        for (let j = i + 1; j < pending.length; j++) {
            const b = pending[j]!
            if (!b.parsed || b.roomKey !== a.roomKey) continue
            if (overlaps(a.parsed.checkIn, a.parsed.checkOut, b.parsed.checkIn, b.parsed.checkOut)) {
                a.messages.push(`Dates overlap row ${b.row.excelRow} for the same room`)
                b.messages.push(`Dates overlap row ${a.row.excelRow} for the same room`)
            }
        }
    })

    const valid: BookingPreviewRow[] = []
    const issues: RowIssue[] = []
    pending.forEach(({ row, parsed, messages }) => {
        if (messages.length > 0) {
            issues.push({ excelRow: row.excelRow, messages })
            return
        }
        if (parsed) valid.push(parsed)
    })

    return { valid, issues }
}
