import {LOW_STOCK_THRESHOLD, getStockStatus} from "@/lib/utils";

describe('getStockStatus', () => {
    describe('with the default threshold', () => {
        it.each([
            ["zero units", 0, "out-of-stock"],
            ["negative units", -5, "out-of-stock"],
            ["one unit", 1, "low-stock"],
            ["exactly at the threshold", LOW_STOCK_THRESHOLD, "low-stock"],
            ["one above the threshold", LOW_STOCK_THRESHOLD + 1, "in-stock"],
            ["well stocked", 500, "in-stock"],
        ])("returns %s for %s", (_label, units, expected) => {
            expect(getStockStatus(units)).toBe(expected);
        })
    });

    describe('with a custom threshold', () => {
        it.each([
            ["below", 3, 5, "low-stock"],
            ["at", 5, 5, "low-stock"],
            ["above", 6, 5, "in-stock"],
        ])("treats %s a threshold of %s correctly", (_label, units, threshold, expected) => {
            expect(getStockStatus(units, threshold)).toBe(expected);
        })

        // Out-of-stock is checked first, so it wins even when the threshold is zero
        // and the low-stock comparison would also match.
        it('reports out-of-stock at zero even with a zero threshold', () => {
            expect(getStockStatus(0, 0)).toBe("out-of-stock");
        })

        it('reports in-stock above a zero threshold', () => {
            expect(getStockStatus(1, 0)).toBe("in-stock");
        })
    });
});
