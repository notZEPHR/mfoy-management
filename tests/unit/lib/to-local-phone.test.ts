import { toLocalPhone } from "@/lib/utils"

describe("toLocalPhone", () => {
    describe("valid numbers, returned as 0XXXXXXXXX", () => {
        it.each([
            ["local with leading zero", "0745123456", "0745123456"],
            ["bare 9-digit (zero stripped by Excel)", "745123456", "0745123456"],
            ["international", "255745123456", "0745123456"],
            ["plus prefix", "+255745123456", "0745123456"],
            ["with spaces", "0745 123 456", "0745123456"],
            ["with hyphens", "0745-123-456", "0745123456"],
        ])("%s", (_label, input, expected) => {
            expect(toLocalPhone(input)).toBe(expected)
        })
    })

    describe("invalid input, returns null", () => {
        it.each([
            ["empty", ""],
            ["letters", "0745ABC456"],
            ["too short", "0745"],
            ["too long", "07451234567"],
            ["foreign country code", "+14155552671"],
        ])("%s", (_label, input) => {
            expect(toLocalPhone(input)).toBeNull()
        })
    })
})
