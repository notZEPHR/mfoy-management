import {computeChange} from "@/lib/utils";

// The three branches exist because a percentage is only meaningful when there is a
// real, same-signed baseline. Dividing by a zero or sign-flipped previous value
// produces a number that is arithmetically valid and completely misleading on a
// dashboard, so those cases return pct: null and a note instead.
describe('computeChange', () => {
    describe('no baseline (previous is zero)', () => {
        it('reports flat when both are zero', () => {
            expect(computeChange(0, 0, "higher-is-good")).toEqual({
                pct: 0,
                direction: "flat",
                sentiment: "neutral",
            });
        })

        it('reports a note instead of a percentage when growing from zero', () => {
            expect(computeChange(5000, 0, "higher-is-good")).toEqual({
                pct: null,
                direction: "up",
                sentiment: "good",
                note: "New this month",
            });
        })

        it('treats growth from zero as bad when higher is bad', () => {
            expect(computeChange(5000, 0, "higher-is-bad")).toMatchObject({
                pct: null,
                direction: "up",
                sentiment: "bad",
            });
        })

        it('handles a negative current against a zero baseline', () => {
            expect(computeChange(-200, 0, "higher-is-good")).toMatchObject({
                pct: null,
                direction: "down",
                sentiment: "bad",
                note: "New this month",
            });
        })
    });

    describe('sign flip', () => {
        it('describes a swing to a loss', () => {
            expect(computeChange(-50, 100, "higher-is-good")).toEqual({
                pct: null,
                direction: "down",
                sentiment: "bad",
                note: "Swung to a loss",
            });
        })

        it('describes a swing to a profit', () => {
            expect(computeChange(50, -100, "higher-is-good")).toEqual({
                pct: null,
                direction: "up",
                sentiment: "good",
                note: "Swung to a profit",
            });
        })

        it('inverts sentiment for a higher-is-bad metric', () => {
            expect(computeChange(50, -100, "higher-is-bad")).toMatchObject({
                direction: "up",
                sentiment: "bad",
            });
        })
    });

    describe('normal case', () => {
        it.each([
            ["a 50% increase", 150, 100, 50],
            ["a 50% decrease", 50, 100, -50],
            ["a doubling", 200, 100, 100],
            ["no change", 100, 100, 0],
        ])("computes %s", (_label, current, previous, expected) => {
            expect(computeChange(current, previous, "higher-is-good").pct).toBeCloseTo(expected);
        })

        it.each([
            ["up", 150, 100, "up"],
            ["down", 50, 100, "down"],
            ["flat", 100, 100, "flat"],
        ])("reports direction %s", (_label, current, previous, expected) => {
            expect(computeChange(current, previous, "higher-is-good").direction).toBe(expected);
        })

        // Both values negative is not a sign flip — a loss shrinking from -100 to -50
        // is a 50% improvement, and the ratio uses |previous| so it stays positive.
        it('measures improvement between two negative values', () => {
            expect(computeChange(-50, -100, "higher-is-good")).toEqual({
                pct: 50,
                direction: "up",
                sentiment: "good",
            });
        })

        it('measures a deepening loss', () => {
            expect(computeChange(-200, -100, "higher-is-good")).toMatchObject({
                pct: -100,
                direction: "down",
                sentiment: "bad",
            });
        })
    });

    describe('sentiment polarity', () => {
        it.each([
            ["up", "higher-is-good", "good"],
            ["up", "higher-is-bad", "bad"],
            ["down", "higher-is-good", "bad"],
            ["down", "higher-is-bad", "good"],
        ] as const)("rates %s as %s when %s", (direction, polarity, expected) => {
            const current = direction === "up" ? 150 : 50;

            expect(computeChange(current, 100, polarity).sentiment).toBe(expected);
        })

        // Flat is neutral regardless of which way the metric is supposed to move.
        it.each([
            ["higher-is-good"],
            ["higher-is-bad"],
        ] as const)("rates flat as neutral for %s", (polarity) => {
            expect(computeChange(100, 100, polarity).sentiment).toBe("neutral");
        })
    });
});
