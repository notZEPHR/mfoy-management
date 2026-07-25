import {buildAttributesKey} from "@/lib/utils";
import {AttributeDef} from "@/drizzle/schema/product-type-schema";

const defs: AttributeDef[] = [
    { key: "colour", label: "Colour", kind: "select", options: ["Red", "Blue"] },
    { key: "size", label: "Size", kind: "text" },
];

// This string identifies a product, so two spellings of the same name + attribute
// combination must produce the same key — otherwise the same physical product is
// stored twice — while a different name must produce a different key.
describe('buildAttributesKey', () => {
    it('builds a key from the name then the definition order', () => {
        expect(buildAttributesKey(defs, { colour: "Red", size: "XL" }, "T-Shirt")).toBe("name=t-shirt|colour=red|size=xl");
    })

    // The distinguishing fix: same attributes, different name -> different key, so
    // two brands with identical specs are not treated as the same product.
    it('produces different keys for the same attributes under different names', () => {
        const huaxing = buildAttributesKey(defs, { colour: "Red", size: "XL" }, "Huaxing");
        const dangote = buildAttributesKey(defs, { colour: "Red", size: "XL" }, "Dangote");

        expect(huaxing).not.toBe(dangote);
    })

    it('produces the same key for the same name and attributes', () => {
        const a = buildAttributesKey(defs, { colour: "Red", size: "XL" }, "T-Shirt");
        const b = buildAttributesKey(defs, { colour: "Red", size: "XL" }, "T-Shirt");

        expect(a).toBe(b);
    })

    // Order follows `defs`, not the insertion order of `values`.
    it('ignores the ordering of the values object', () => {
        const a = buildAttributesKey(defs, { colour: "Red", size: "XL" }, "T-Shirt");
        const b = buildAttributesKey(defs, { size: "XL", colour: "Red" }, "T-Shirt");

        expect(a).toBe(b);
    })

    describe('normalisation', () => {
        it.each([
            ["uppercase", { colour: "RED", size: "XL" }, "T-SHIRT"],
            ["mixed case", { colour: "ReD", size: "xL" }, "T-shirt"],
            ["padded with spaces", { colour: "  Red  ", size: " XL " }, "  T-Shirt  "],
        ])("treats %s name and values as equivalent", (_label, values, name) => {
            expect(buildAttributesKey(defs, values, name)).toBe("name=t-shirt|colour=red|size=xl");
        })
    });

    describe('missing values', () => {
        it('emits an empty segment for an absent value', () => {
            expect(buildAttributesKey(defs, { colour: "Red" }, "T-Shirt")).toBe("name=t-shirt|colour=red|size=");
        })

        it('emits empty segments for every absent value', () => {
            expect(buildAttributesKey(defs, {}, "T-Shirt")).toBe("name=t-shirt|colour=|size=");
        })

        it('treats a whitespace-only value as absent', () => {
            expect(buildAttributesKey(defs, { colour: "Red", size: "   " }, "T-Shirt")).toBe("name=t-shirt|colour=red|size=");
        })
    });

    describe('edge cases', () => {
        it('keys on the name alone when there are no definitions', () => {
            expect(buildAttributesKey([], { colour: "Red" }, "Hammer")).toBe("name=hammer");
        })

        // Values with no matching definition are dropped rather than appended, so a
        // stale field left over from an earlier product type cannot change the key.
        it('ignores values that have no definition', () => {
            expect(buildAttributesKey(defs, { colour: "Red", size: "XL", finish: "Matte" }, "T-Shirt"))
                .toBe("name=t-shirt|colour=red|size=xl");
        })
    });
});
