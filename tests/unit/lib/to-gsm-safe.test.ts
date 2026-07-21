import {toGsmSafe} from "@/lib/utils";

// Beem rejects the entire request with API_UNSUPPORTED_VALUE if the message carries
// any Unicode, so a single stray character loses the whole digest. These cases are
// the ones that actually reach the function: names and item labels typed by users,
// and punctuation pasted from Word or a browser.
describe('toGsmSafe', () => {
    describe('passes ASCII through untouched', () => {
        it.each([
            ["plain text", "Cement low (4 left)"],
            ["digits and symbols", "Order #12 - 50% off @ 3,000/="],
            ["newlines", "Line one\nLine two"],
            ["carriage returns", "Line one\r\nLine two"],
            ["empty string", ""],
        ])("preserves %s", (_label, input) => {
            expect(toGsmSafe(input)).toBe(input);
        })
    });

    describe('degrades punctuation to ASCII equivalents', () => {
        it.each([
            ["em dash", "Archispace — supplies", "Archispace - supplies"],
            ["en dash", "3–4 units", "3-4 units"],
            ["minus sign", "5 − 2", "5 - 2"],
            ["curly apostrophe", "Owner’s items", "Owner's items"],
            ["curly double quotes", "“Low stock”", '"Low stock"'],
            ["ellipsis", "Loading…", "Loading..."],
        ])("converts %s", (_label, input, expected) => {
            expect(toGsmSafe(input)).toBe(expected);
        })
    });

    describe('folds accented characters to their base letter', () => {
        it.each([
            ["acute accent", "Café", "Cafe"],
            ["tilde", "Señor", "Senor"],
            ["umlaut", "Müller", "Muller"],
            ["multiple accents", "Crème Brûlée", "Creme Brulee"],
        ])("strips the %s", (_label, input, expected) => {
            expect(toGsmSafe(input)).toBe(expected);
        })
    });

    describe('drops characters with no ASCII equivalent', () => {
        it.each([
            ["emoji", "Low stock 🚨", "Low stock "],
            ["non-latin script", "Bidhaa 商品", "Bidhaa "],
            ["currency symbol", "Cost: €50", "Cost: 50"],
        ])("removes %s", (_label, input, expected) => {
            expect(toGsmSafe(input)).toBe(expected);
        })
    });

    // The whole point of the function: whatever goes in, what comes out must be
    // representable in GSM-7. Asserting the property directly catches characters no
    // individual case above thought to cover.
    it('never returns a character outside printable ASCII', () => {
        const messy = "Café — “Señor” 🚨 商品 €50 don’t…";

        expect(toGsmSafe(messy)).toMatch(/^[\x20-\x7E\r\n]*$/);
    })
});
