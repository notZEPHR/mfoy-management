import { resolveLastReplaced } from "@/lib/utils"

describe("resolveLastReplaced", () => {
    describe("rotation off (replaceEveryDays is null/undefined)", () => {
        it("returns null even when a date was supplied", () => {
            expect(resolveLastReplaced(null, "2026-07-01")).toBeNull()
            expect(resolveLastReplaced(undefined, "2026-07-01")).toBeNull()
        })
    })

    describe("rotation on with a date", () => {
        it("returns that date as a Date", () => {
            const result = resolveLastReplaced(90, "2026-07-01")
            expect(result).toBeInstanceOf(Date)
            expect(result?.toISOString().slice(0, 10)).toBe("2026-07-01")
        })

        it("accepts a Date as well as a string", () => {
            const input = new Date("2026-03-15T00:00:00.000Z")
            expect(resolveLastReplaced(180, input)?.toISOString()).toBe(input.toISOString())
        })
    })

    describe("rotation on with no date — the bug this fixes", () => {
        // Blank must anchor to today, not null. A null anchor makes the reminder
        // query (which requires lastReplacedAt IS NOT NULL) never fire.
        it("starts the cycle today when the date is blank", () => {
            const before = Date.now()
            const result = resolveLastReplaced(90, null)
            const after = Date.now()

            expect(result).toBeInstanceOf(Date)
            expect(result!.getTime()).toBeGreaterThanOrEqual(before)
            expect(result!.getTime()).toBeLessThanOrEqual(after)
        })

        it("treats an empty string the same as null", () => {
            expect(resolveLastReplaced(90, "")).toBeInstanceOf(Date)
            expect(resolveLastReplaced(90, undefined)).toBeInstanceOf(Date)
        })

        it("never returns null while rotation is on", () => {
            expect(resolveLastReplaced(365, null)).not.toBeNull()
        })
    })
})
