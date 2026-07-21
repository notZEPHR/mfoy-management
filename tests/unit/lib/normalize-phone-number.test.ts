import {normalizePhoneNumber} from "@/lib/utils";

describe('normalizePhoneNumber', () => {
    describe('accepted formats', () => {
        it.each([
            ["international", "255712345678", "255712345678"],
            ["local with leading 0", "0712345678", "255712345678"],
            ["bare subscriber", "712345678", "255712345678"],
            ["plus prefix", "+255712345678", "255712345678"],
            ["spaces", "255 712 345 678", "255712345678"],
            ["hyphens", "0712-345-678", "255712345678"],
            ["parenthesis", "(0712) 345678", "255712345678"],
            ["surrounding spaces", " 255712345678 ", "255712345678"],
        ])("normalizes %s", (_label, input, expected) => {
            expect(normalizePhoneNumber(input)).toEqual(expected);
        })
    });

    describe('rejected input', () => {
        it.each([
            ["empty string", ""],
            ["letters", "invalidPhoneNumber"],
            ["too short", "7123456"],
            ["too long", "07123456789"],
            ["foreign country code", "+14155552671"],
            ["digits only, 8", "12345678"],
            ["embedded plus", "07+12345678"],
        ])("returns null for %s", (_label, input) => {
            expect(normalizePhoneNumber(input)).toBeNull();
        })
    });
});