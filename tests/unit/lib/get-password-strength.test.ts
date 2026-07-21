import {getPasswordStrength} from "@/lib/utils";

// Drives the live checklist on the sign-up form. Each flag is independent — the
// function reports which requirements are met, it does not accept or reject.
describe('getPasswordStrength', () => {
    describe('length', () => {
        it.each([
            ["seven characters", "Abc123!", false],
            ["exactly eight", "Abc1234!", true],
            ["well over eight", "Abcdefgh1234!", true],
        ])("reports %s as %s", (_label, password, expected) => {
            expect(getPasswordStrength(password).length).toBe(expected);
        })
    });

    describe('character classes', () => {
        it.each([
            ["an uppercase letter", "hasUpper", "Password", true],
            ["no uppercase letter", "hasUpper", "password", false],
            ["a digit", "hasNumber", "password1", true],
            ["no digit", "hasNumber", "password", false],
            ["a symbol", "hasSpecial", "password!", true],
            ["a space as a symbol", "hasSpecial", "pass word", true],
            ["no symbol", "hasSpecial", "password1", false],
        ] as const)("detects %s", (_label, flag, password, expected) => {
            expect(getPasswordStrength(password)[flag]).toBe(expected);
        })
    });

    describe('combined results', () => {
        it('reports every requirement met', () => {
            expect(getPasswordStrength("Password1!")).toEqual({
                length: true,
                hasUpper: true,
                hasNumber: true,
                hasSpecial: true,
            });
        })

        it('reports every requirement unmet', () => {
            expect(getPasswordStrength("abc")).toEqual({
                length: false,
                hasUpper: false,
                hasNumber: false,
                hasSpecial: false,
            });
        })
    });

    describe('empty input', () => {
        // The default parameter exists so the checklist can render before the user has
        // typed anything, rather than throwing on undefined.
        it.each([
            ["an empty string", ""],
            ["no argument", undefined],
        ])("returns all false for %s", (_label, password) => {
            expect(getPasswordStrength(password)).toEqual({
                length: false,
                hasUpper: false,
                hasNumber: false,
                hasSpecial: false,
            });
        })
    });
});
