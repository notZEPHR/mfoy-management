import {generateSku} from "@/lib/utils";
import {AttributeDef} from "@/drizzle/schema/product-type-schema";

const defs: AttributeDef[] = [
    { key: "colour", label: "Colour", kind: "select", options: ["Red"] },
    { key: "size", label: "Size", kind: "text" },
];

describe('generateSku', () => {
    describe('category and name', () => {
        it('takes four characters of the category and five of the name', () => {
            expect(generateSku("Plumbing", "Copper Pipe")).toBe("PLUM-COPPE");
        })

        it.each([
            ["short inputs", "Pipe", "Tap", "PIPE-TAP"],
            ["lowercase input", "plumbing", "copper pipe", "PLUM-COPPE"],
            ["spaces inside words", "Bulk Goods", "Portland Cement", "BULK-PORTL"],
            ["punctuation", "Tools & Kit", "Wrench (10mm)", "TOOL-WRENC"],
        ])("handles %s", (_label, category, name, expected) => {
            expect(generateSku(category, name)).toBe(expected);
        })
    });

    describe('attribute segments', () => {
        it('appends a segment per populated attribute', () => {
            expect(generateSku("Plumbing", "Copper Pipe", defs, { colour: "Red", size: "20mm" }))
                .toBe("PLUM-COPPE-RED-20MM");
        })

        it('follows definition order, not value order', () => {
            const a = generateSku("Plumbing", "Copper Pipe", defs, { colour: "Red", size: "20mm" });
            const b = generateSku("Plumbing", "Copper Pipe", defs, { size: "20mm", colour: "Red" });

            expect(a).toBe(b);
        })

        it.each([
            ["a missing value", { colour: "Red" }, "PLUM-COPPE-RED"],
            ["a whitespace-only value", { colour: "Red", size: "  " }, "PLUM-COPPE-RED"],
            ["an empty value", { colour: "Red", size: "" }, "PLUM-COPPE-RED"],
            ["no values at all", {}, "PLUM-COPPE"],
        ])("skips %s", (_label, values, expected) => {
            expect(generateSku("Plumbing", "Copper Pipe", defs, values)).toBe(expected);
        })

        it('truncates a long attribute value to six characters', () => {
            expect(generateSku("Plumbing", "Copper Pipe", defs, { colour: "Cornflower" }))
                .toBe("PLUM-COPPE-CORNFL");
        })
    });

    describe('degenerate input', () => {
        // filter(Boolean) drops empty segments so the SKU never contains a bare "--".
        it.each([
            ["an empty category", "", "Copper Pipe", "COPPE"],
            ["an empty name", "Plumbing", "", "PLUM"],
            ["a punctuation-only category", "!!!", "Copper Pipe", "COPPE"],
        ])("omits the segment for %s", (_label, category, name, expected) => {
            expect(generateSku(category, name)).toBe(expected);
        })

        it('returns an empty string when both parts are empty', () => {
            expect(generateSku("", "")).toBe("");
        })
    });

    // Not a uniqueness guarantee: two names sharing their first five characters
    // collide by design, and the attribute segments are what separate variants.
    it('produces the same stem for names sharing a prefix', () => {
        expect(generateSku("Bulk", "Cement Grey")).toBe(generateSku("Bulk", "Cement White"));
    })
});
