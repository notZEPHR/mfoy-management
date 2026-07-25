import {formatCurrency} from "@/lib/utils";

// Intl separates the symbol from the amount with U+00A0 (a non-breaking space), not a
// plain space. Spelling it out here rather than typing " " keeps these assertions from
// failing for a reason nobody can see in the diff.
const NBSP = " ";

describe('formatCurrency', () => {
    describe('numeric input', () => {
        it.each([
            ["zero", 0, `TSh${NBSP}0`],
            ["a small amount", 1000, `TSh${NBSP}1,000`],
            ["a grouped amount", 999999, `TSh${NBSP}999,999`],
            ["just under the millions cutoff", 99_999_999, `TSh${NBSP}99,999,999`],
        ])("formats %s", (_label, input, expected) => {
            expect(formatCurrency(input)).toBe(expected);
        })

        it.each([
            ["rounds up", 1500.6, `TSh${NBSP}1,501`],
            ["rounds down", 1500.4, `TSh${NBSP}1,500`],
        ])("drops the fractional part and %s", (_label, input, expected) => {
            expect(formatCurrency(input)).toBe(expected);
        })

        it('puts the minus before the symbol for a negative amount', () => {
            expect(formatCurrency(-1000)).toBe(`-TSh${NBSP}1,000`);
        })
    });

    describe('the millions shorthand', () => {
        // Kicks in at exactly 100,000,000 — below it the full grouped number is shown.
        it.each([
            ["at the cutoff", 100_000_000, "TSh 100 Mil"],
            ["above the cutoff", 250_000_000, "TSh 250 Mil"],
            ["rounding to the nearest million", 249_600_000, "TSh 250 Mil"],
        ])("abbreviates %s", (_label, input, expected) => {
            expect(formatCurrency(input)).toBe(expected);
        })

        // The shorthand is built by hand, so it uses a plain space unlike the Intl path.
        it('uses a plain space, not a non-breaking one', () => {
            expect(formatCurrency(100_000_000)).not.toContain(NBSP);
        })

        // Built from the magnitude with the sign prepended, so a large loss reads
        // "-TSh 150 Mil" and not "TSh -150 Mil".
        it.each([
            ["a large loss", -150_000_000, "-TSh 150 Mil"],
            ["at the negative cutoff", -100_000_000, "-TSh 100 Mil"],
        ])("prepends the minus for %s", (_label, input, expected) => {
            expect(formatCurrency(input)).toBe(expected);
        })
    });

    describe('string input', () => {
        it.each([
            ["a numeric string", "1000", `TSh${NBSP}1,000`],
            ["a decimal string", "1500.6", `TSh${NBSP}1,501`],
        ])("coerces %s", (_label, input, expected) => {
            expect(formatCurrency(input)).toBe(expected);
        })
    });

    describe('array input', () => {
        it('sums the amounts', () => {
            expect(formatCurrency([{ amount: "1000" }, { amount: "2000" }])).toBe(`TSh${NBSP}3,000`);
        })

        it('returns zero for an empty array', () => {
            expect(formatCurrency([])).toBe(`TSh${NBSP}0`);
        })

        // One unparseable row poisons the whole sum via NaN, which the guard then
        // reports as zero rather than "TShNaN".
        it('falls back to zero when any amount is unparseable', () => {
            expect(formatCurrency([{ amount: "1000" }, { amount: "abc" }])).toBe("TSh 0");
        })
    });

    describe('unparseable input', () => {
        it.each([
            ["a non-numeric string", "abc"],
            ["an empty-ish string", "not a number"],
            ["NaN", NaN],
        ])("returns the fallback for %s", (_label, input) => {
            expect(formatCurrency(input)).toBe("TSh 0");
        })

        // The fallback is a hardcoded literal while the Intl path emits a non-breaking
        // space, so these two "TSh 0" strings are not equal. Pinned deliberately: it is
        // a real inconsistency, and a test that used a plain space everywhere would hide
        // it behind a confusing failure.
        it('is not string-equal to a formatted zero', () => {
            expect(formatCurrency("abc")).not.toBe(formatCurrency(0));
        })
    });
});
