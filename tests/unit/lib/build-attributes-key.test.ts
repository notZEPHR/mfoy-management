import {buildAttributesKey} from "@/lib/utils";
import {AttributeDef} from "@/drizzle/schema/product-type-schema";

const defs: AttributeDef[] = [
    { key: "colour", label: "Colour", kind: "select", options: ["Red", "Blue"] },
    { key: "size", label: "Size", kind: "text" },
];

// This string identifies a variant, so two spellings of the same combination must
// produce the same key — otherwise the same physical product is stored twice.
describe('buildAttributesKey', () => {
    it('builds a key from the definition order', () => {
        expect(buildAttributesKey(defs, { colour: "Red", size: "XL" })).toBe("colour=red|size=xl");
    })

    // Order follows `defs`, not the insertion order of `values`. Without this the same
    // variant keys differently depending on how the form serialised its fields.
    it('ignores the ordering of the values object', () => {
        const a = buildAttributesKey(defs, { colour: "Red", size: "XL" });
        const b = buildAttributesKey(defs, { size: "XL", colour: "Red" });

        expect(a).toBe(b);
    })

    describe('normalisation', () => {
        it.each([
            ["uppercase", { colour: "RED", size: "XL" }],
            ["mixed case", { colour: "ReD", size: "xL" }],
            ["padded with spaces", { colour: "  Red  ", size: " XL " }],
        ])("treats %s values as equivalent", (_label, values) => {
            expect(buildAttributesKey(defs, values)).toBe("colour=red|size=xl");
        })
    });

    describe('missing values', () => {
        it('emits an empty segment for an absent value', () => {
            expect(buildAttributesKey(defs, { colour: "Red" })).toBe("colour=red|size=");
        })

        it('emits empty segments for every absent value', () => {
            expect(buildAttributesKey(defs, {})).toBe("colour=|size=");
        })

        it('treats a whitespace-only value as absent', () => {
            expect(buildAttributesKey(defs, { colour: "Red", size: "   " })).toBe("colour=red|size=");
        })
    });

    describe('edge cases', () => {
        it('returns an empty string when there are no definitions', () => {
            expect(buildAttributesKey([], { colour: "Red" })).toBe("");
        })

        // Values with no matching definition are dropped rather than appended, so a
        // stale field left over from an earlier product type cannot change the key.
        it('ignores values that have no definition', () => {
            expect(buildAttributesKey(defs, { colour: "Red", size: "XL", finish: "Matte" }))
                .toBe("colour=red|size=xl");
        })
    });
});
