import {getMonthBoundaries} from "@/lib/utils";

// Boundaries are computed for Africa/Dar_es_Salaam (UTC+3, no DST) but returned as UTC
// instants, so every expectation below is the naive local midnight shifted back three
// hours. Without a frozen clock these tests would assert about whatever month the suite
// happens to run in.
const freeze = (iso: string) => {
    jest.useFakeTimers().setSystemTime(new Date(iso));
};

describe('getMonthBoundaries', () => {
    afterEach(() => {
        jest.useRealTimers();
    });

    describe('mid-month', () => {
        beforeEach(() => freeze("2026-03-15T12:00:00Z"));

        it('returns the start of the current month', () => {
            expect(getMonthBoundaries().startOfThisMonth.toISOString()).toBe("2026-02-28T21:00:00.000Z");
        })

        it('returns the start of the next month', () => {
            expect(getMonthBoundaries().startOfNextMonth.toISOString()).toBe("2026-03-31T21:00:00.000Z");
        })

        it('returns the start of the previous month', () => {
            expect(getMonthBoundaries().startOfLastMonth.toISOString()).toBe("2026-01-31T21:00:00.000Z");
        })

        it('orders the three boundaries', () => {
            const { startOfLastMonth, startOfThisMonth, startOfNextMonth } = getMonthBoundaries();

            expect(startOfLastMonth.getTime()).toBeLessThan(startOfThisMonth.getTime());
            expect(startOfThisMonth.getTime()).toBeLessThan(startOfNextMonth.getTime());
        })
    });

    describe('year rollover', () => {
        it('rolls forward from December to January', () => {
            freeze("2026-12-15T12:00:00Z");

            expect(getMonthBoundaries().startOfNextMonth.toISOString()).toBe("2026-12-31T21:00:00.000Z");
        })

        it('rolls back from January to December', () => {
            freeze("2026-01-15T12:00:00Z");

            expect(getMonthBoundaries().startOfLastMonth.toISOString()).toBe("2025-11-30T21:00:00.000Z");
        })
    });

    describe('timezone boundary', () => {
        // 22:00 UTC on 28 February is already 01:00 on 1 March in Dar es Salaam, so the
        // "current month" must be March. Computing this from UTC parts would report
        // February and silently shift every dashboard total by a month.
        it('uses the local date, not the UTC date', () => {
            freeze("2026-02-28T22:00:00Z");

            expect(getMonthBoundaries().startOfThisMonth.toISOString()).toBe("2026-02-28T21:00:00.000Z");
        })

        // The mirror case: 21:00 UTC on 28 February is still 28 February locally.
        it('stays in the previous month before the local day rolls over', () => {
            freeze("2026-02-28T20:59:00Z");

            expect(getMonthBoundaries().startOfThisMonth.toISOString()).toBe("2026-01-31T21:00:00.000Z");
        })
    });

    describe('leap year', () => {
        it('handles February in a leap year', () => {
            freeze("2028-02-15T12:00:00Z");

            expect(getMonthBoundaries().startOfNextMonth.toISOString()).toBe("2028-02-29T21:00:00.000Z");
        })
    });
});
