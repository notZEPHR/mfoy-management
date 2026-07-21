import {deriveKey} from "@/lib/utils";

// Turns a human label ("Screen Size") into the stable identifier stored in the
// product type's attribute definitions. It is used as an object key, so collisions
// and stray underscores both matter.
describe('deriveKey', () => {
    describe('normal labels', () => {
        it.each([
            ["single word", "Colour", "colour"],
            ["two words", "Screen Size", "screen_size"],
            ["already lowercase", "weight", "weight"],
            ["mixed case", "ThreadType", "threadtype"],
            ["digits", "Voltage 240V", "voltage_240v"],
        ])("converts a %s", (_label, input, expected) => {
            expect(deriveKey(input)).toBe(expected);
        })
    });

    describe('punctuation and spacing', () => {
        it.each([
            ["surrounding whitespace", "  Screen Size  ", "screen_size"],
            ["repeated spaces", "Screen    Size", "screen_size"],
            ["hyphens", "Screen-Size", "screen_size"],
            ["slashes", "Width/Height", "width_height"],
            ["mixed punctuation", "Size (mm)", "size_mm"],
            ["trailing punctuation", "Weight:", "weight"],
            ["leading punctuation", "#Grade", "grade"],
        ])("collapses %s", (_label, input, expected) => {
            expect(deriveKey(input)).toBe(expected);
        })
    });

    describe('degenerate input', () => {
        it.each([
            ["an empty string", ""],
            ["only whitespace", "   "],
            ["only punctuation", "!!!"],
            ["only underscores", "___"],
        ])("returns an empty string for %s", (_label, input) => {
            expect(deriveKey(input)).toBe("");
        })
    });

    // Worth pinning: labels that differ only by punctuation collapse to the same key.
    // That is the intended behaviour, but it means two attributes named "Size (mm)"
    // and "Size mm" would silently share storage.
    it('collapses labels that differ only in punctuation', () => {
        expect(deriveKey("Size (mm)")).toBe(deriveKey("Size mm"));
    })
});
