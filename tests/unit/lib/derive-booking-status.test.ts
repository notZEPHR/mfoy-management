import { deriveBookingStatus } from "@/lib/utils"

const CHECK_IN = "2026-07-10"
const CHECK_OUT = "2026-07-15"

describe("deriveBookingStatus", () => {
    it("is reserved before the stay begins", () => {
        expect(deriveBookingStatus(CHECK_IN, CHECK_OUT, new Date("2026-07-01"))).toBe("reserved")
    })

    it("is checked-in during the stay", () => {
        expect(deriveBookingStatus(CHECK_IN, CHECK_OUT, new Date("2026-07-12"))).toBe("checked-in")
    })

    it("is checked-out after the stay ends", () => {
        expect(deriveBookingStatus(CHECK_IN, CHECK_OUT, new Date("2026-07-20"))).toBe("checked-out")
    })

    describe("boundaries", () => {
        it("counts the guest as in on the check-in instant", () => {
            expect(deriveBookingStatus(CHECK_IN, CHECK_OUT, new Date("2026-07-10T00:00:00Z"))).toBe("checked-in")
        })

        it("counts the guest as out on the check-out instant", () => {
            expect(deriveBookingStatus(CHECK_IN, CHECK_OUT, new Date("2026-07-15T00:00:00Z"))).toBe("checked-out")
        })

        it("is checked-in the moment before check-out", () => {
            expect(deriveBookingStatus(CHECK_IN, CHECK_OUT, new Date("2026-07-14T23:59:59Z"))).toBe("checked-in")
        })
    })

    it("accepts Date objects as well as strings", () => {
        expect(deriveBookingStatus(new Date(CHECK_IN), new Date(CHECK_OUT), new Date("2026-07-12"))).toBe("checked-in")
    })
})
