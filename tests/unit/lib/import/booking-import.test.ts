import { checkBookingRows, type RoomOption } from "@/lib/import/booking-import"
import type { RawRow } from "@/lib/import/parse-workbook"

const row = (excelRow: number, values: Partial<Record<string, string>>): RawRow => ({
    excelRow,
    values: {
        Guest: "", Phone: "", From: "", To: "", Room: "",
        "Check In": "", "Check Out": "", Nights: "", Amount: "", "Payment Method": "",
        ...values,
    },
})

const ROOMS: RoomOption[] = [
    { id: "r1", number: "101", price: 50000 },
    { id: "r2", number: "102", price: 80000 },
]

const NOW = new Date("2026-07-12")

const validRow = {
    Guest: "John Doe",
    Phone: "0712345678",
    From: "Dar",
    To: "Arusha",
    Room: "101",
    "Check In": "2026-07-10",
    "Check Out": "2026-07-15",
    "Payment Method": "cash",
}

const check = (rows: RawRow[]) => checkBookingRows(rows, ROOMS, NOW)

describe("checkBookingRows", () => {
    describe("a clean row", () => {
        it("is accepted, with nights/amount/status derived and Nights/Amount cells ignored", () => {
            const { valid, issues } = check([
                row(2, { ...validRow, Nights: "999", Amount: "1" }),
            ])

            expect(issues).toHaveLength(0)
            expect(valid[0]).toMatchObject({
                guestName: "John Doe",
                guestPhone: "0712345678",
                roomNumber: "101",
                nights: 5,          // 5 nights, not the sheet's 999
                amount: 250000,     // 5 * 50000, not the sheet's 1
                status: "checked-in",
            })
        })

        it("normalises the phone and resolves the room case-insensitively", () => {
            const { valid } = check([row(2, { ...validRow, Phone: "255712345678", Room: "101" })])
            expect(valid[0]?.guestPhone).toBe("0712345678")
        })

        it("accepts the payment method label as well as the value", () => {
            const { valid } = check([row(2, { ...validRow, "Payment Method": "Mobile" })])
            expect(valid[0]?.paymentMethod).toBe("mobile")
        })
    })

    describe("derived status", () => {
        it("is reserved for a future stay", () => {
            const { valid } = check([row(2, { ...validRow, "Check In": "2026-08-01", "Check Out": "2026-08-05" })])
            expect(valid[0]?.status).toBe("reserved")
        })

        it("is checked-out for a past stay", () => {
            const { valid } = check([row(2, { ...validRow, "Check In": "2026-06-01", "Check Out": "2026-06-05" })])
            expect(valid[0]?.status).toBe("checked-out")
        })
    })

    describe("field validation", () => {
        it("rejects an unknown room", () => {
            const { valid, issues } = check([row(2, { ...validRow, Room: "999" })])
            expect(valid).toHaveLength(0)
            expect(issues[0]?.messages.join(" ")).toMatch(/no room numbered/i)
        })

        it("rejects a phone with letters", () => {
            const { issues } = check([row(2, { ...validRow, Phone: "07ABC" })])
            expect(issues[0]?.messages.join(" ")).toMatch(/phone/i)
        })

        it("rejects check-out on or before check-in", () => {
            const { issues } = check([row(2, { ...validRow, "Check In": "2026-07-10", "Check Out": "2026-07-10" })])
            expect(issues[0]?.messages.join(" ")).toMatch(/check out must be after check in/i)
        })

        it("rejects an unknown payment method", () => {
            const { issues } = check([row(2, { ...validRow, "Payment Method": "crypto" })])
            expect(issues[0]?.messages.join(" ")).toMatch(/payment method/i)
        })

        it("rejects a missing guest name", () => {
            const { issues } = check([row(2, { ...validRow, Guest: "" })])
            expect(issues[0]?.messages.join(" ")).toMatch(/guest/i)
        })
    })

    describe("overlaps within the file", () => {
        it("flags two overlapping stays for the same room, naming both", () => {
            const { valid, issues } = check([
                row(2, { ...validRow, Room: "101", "Check In": "2026-07-10", "Check Out": "2026-07-15" }),
                row(3, { ...validRow, Room: "101", "Check In": "2026-07-14", "Check Out": "2026-07-18" }),
            ])
            expect(valid).toHaveLength(0)
            expect(issues).toHaveLength(2)
            expect(issues.find((i) => i.excelRow === 2)?.messages.join(" ")).toMatch(/overlap row 3/i)
            expect(issues.find((i) => i.excelRow === 3)?.messages.join(" ")).toMatch(/overlap row 2/i)
        })

        it("allows back-to-back stays for the same room (checkout meets checkin)", () => {
            const { issues } = check([
                row(2, { ...validRow, Room: "101", "Check In": "2026-07-10", "Check Out": "2026-07-15" }),
                row(3, { ...validRow, Room: "101", "Check In": "2026-07-15", "Check Out": "2026-07-18" }),
            ])
            expect(issues).toHaveLength(0)
        })

        it("does not flag overlapping stays in different rooms", () => {
            const { issues } = check([
                row(2, { ...validRow, Room: "101", "Check In": "2026-07-10", "Check Out": "2026-07-15" }),
                row(3, { ...validRow, Room: "102", "Check In": "2026-07-12", "Check Out": "2026-07-16" }),
            ])
            expect(issues).toHaveLength(0)
        })
    })
})
