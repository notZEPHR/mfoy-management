import { SupplierSchema } from "@/lib/form-schemas"

const base = {
    name: "Acme Cement",
    region: "Dar es Salaam",
    country: "TZ" as const,
    status: "active" as const,
}

const parsePhone = (phone: string | undefined) =>
    SupplierSchema.safeParse({ ...base, phone })

describe("SupplierSchema phone rule", () => {
    it("accepts a blank phone (the field is optional)", () => {
        expect(parsePhone("").success).toBe(true)
        expect(parsePhone(undefined).success).toBe(true)
    })

    it("accepts a valid local number", () => {
        expect(parsePhone("0712345678").success).toBe(true)
    })

    it("accepts spaced and hyphenated numbers", () => {
        expect(parsePhone("0712 345 678").success).toBe(true)
        expect(parsePhone("0712-345-678").success).toBe(true)
    })

    it("rejects a phone with letters", () => {
        const result = parsePhone("0712ABC678")
        expect(result.success).toBe(false)
        if (!result.success) {
            expect(result.error.issues.some((i) => /phone/i.test(i.message))).toBe(true)
        }
    })

    it("rejects a number that is too short or too long", () => {
        expect(parsePhone("0712").success).toBe(false)
        expect(parsePhone("07123456789").success).toBe(false)
    })

    // The schema only validates; normalisation to 0XXXXXXXXX happens in the
    // server action, so the parsed value here is still the raw string.
    it("does not transform the phone value", () => {
        const result = parsePhone("255712345678")
        expect(result.success).toBe(true)
        if (result.success) expect(result.data.phone).toBe("255712345678")
    })
})
