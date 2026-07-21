import {composeItemName} from "@/lib/utils";
import {AttributeDef} from "@/drizzle/schema/product-type-schema";

const defs: AttributeDef[] = [
    { key: "colour", label: "Colour", kind: "select", options: ["Red"] },
    { key: "size", label: "Size", kind: "text" },
];

// The display name shown to users, built from the base name plus whichever attribute
// values are filled in. Unlike buildAttributesKey it preserves the user's casing.
describe('composeItemName', () => {
    it('appends each attribute value in definition order', () => {
        expect(composeItemName("Copper Pipe", defs, { colour: "Red", size: "20mm" }))
            .toBe("Copper Pipe Red 20mm");
    })

    it('preserves the original casing of values', () => {
        expect(composeItemName("Copper Pipe", defs, { colour: "RED", size: "20MM" }))
            .toBe("Copper Pipe RED 20MM");
    })

    it('follows definition order rather than value order', () => {
        const a = composeItemName("Copper Pipe", defs, { colour: "Red", size: "20mm" });
        const b = composeItemName("Copper Pipe", defs, { size: "20mm", colour: "Red" });

        expect(a).toBe(b);
    })

    describe('omitted values', () => {
        it.each([
            ["a missing value", { colour: "Red" }, "Copper Pipe Red"],
            ["an empty value", { colour: "Red", size: "" }, "Copper Pipe Red"],
            ["a whitespace-only value", { colour: "Red", size: "   " }, "Copper Pipe Red"],
            ["every value", {}, "Copper Pipe"],
        ])("drops %s without leaving a double space", (_label, values, expected) => {
            expect(composeItemName("Copper Pipe", defs, values)).toBe(expected);
        })
    });

    describe('defaults', () => {
        it('returns the bare name when no definitions are given', () => {
            expect(composeItemName("Copper Pipe")).toBe("Copper Pipe");
        })

        it('returns the bare name when definitions exist but values do not', () => {
            expect(composeItemName("Copper Pipe", defs)).toBe("Copper Pipe");
        })
    });

    // Values are inserted verbatim, so a padded value carries its spaces into the
    // display name. Pinned because it is a plausible source of "Copper Pipe  Red".
    it('does not trim whitespace inside a populated value', () => {
        expect(composeItemName("Copper Pipe", defs, { colour: " Red " }))
            .toBe("Copper Pipe  Red ");
    })
});
