import {buildWeekWindow} from "@/lib/utils";

// Produces the seven-day strip on the dashboard, oldest first, keyed by the local
// (Africa/Dar_es_Salaam) date. Keys are what chart data is joined on, so an off-by-one
// here silently misattributes a day's takings.
describe('buildWeekWindow', () => {
    afterEach(() => {
        jest.useRealTimers();
    });

    const freeze = (iso: string) => {
        jest.useFakeTimers().setSystemTime(new Date(iso));
    };

    describe('shape', () => {
        beforeEach(() => freeze("2026-03-15T12:00:00Z"));

        it('returns seven entries', () => {
            expect(buildWeekWindow()).toHaveLength(7);
        })

        it('ends with today', () => {
            const week = buildWeekWindow();

            expect(week[week.length - 1]!.key).toBe("2026-03-15");
        })

        it('starts six days before today', () => {
            expect(buildWeekWindow()[0]!.key).toBe("2026-03-09");
        })

        it('lists the days in ascending order', () => {
            const keys = buildWeekWindow().map((d) => d.key);

            expect(keys).toEqual([...keys].sort());
        })

        it('produces a contiguous run of dates', () => {
            expect(buildWeekWindow().map((d) => d.key)).toEqual([
                "2026-03-09",
                "2026-03-10",
                "2026-03-11",
                "2026-03-12",
                "2026-03-13",
                "2026-03-14",
                "2026-03-15",
            ]);
        })
    });

    describe('labels', () => {
        beforeEach(() => freeze("2026-03-15T12:00:00Z"));

        it('gives every entry a short weekday label', () => {
            for (const day of buildWeekWindow()) {
                expect(day.label).toMatch(/^[A-Za-z]{3}$/);
            }
        })

        // Seven consecutive days cover each weekday exactly once; a duplicate would mean
        // the date arithmetic skipped or repeated a day.
        it('covers seven distinct weekdays', () => {
            const labels = buildWeekWindow().map((d) => d.label);

            expect(new Set(labels).size).toBe(7);
        })
    });

    describe('month and year rollover', () => {
        it('spans a month boundary', () => {
            freeze("2026-03-02T12:00:00Z");

            expect(buildWeekWindow().map((d) => d.key)).toEqual([
                "2026-02-24",
                "2026-02-25",
                "2026-02-26",
                "2026-02-27",
                "2026-02-28",
                "2026-03-01",
                "2026-03-02",
            ]);
        })

        it('spans a year boundary', () => {
            freeze("2026-01-02T12:00:00Z");

            expect(buildWeekWindow()[0]!.key).toBe("2025-12-27");
        })

        it('includes the leap day', () => {
            freeze("2028-03-01T12:00:00Z");

            expect(buildWeekWindow().map((d) => d.key)).toContain("2028-02-29");
        })
    });

    describe('timezone boundary', () => {
        // 22:00 UTC is already the next day in Dar es Salaam. Deriving "today" from UTC
        // would shift the whole window back by one.
        it('uses the local date when UTC is still on the previous day', () => {
            freeze("2026-03-15T22:00:00Z");

            const week = buildWeekWindow();

            expect(week[week.length - 1]!.key).toBe("2026-03-16");
        })

        it('stays on the current local day just before midnight local time', () => {
            freeze("2026-03-15T20:59:00Z");

            const week = buildWeekWindow();

            expect(week[week.length - 1]!.key).toBe("2026-03-15");
        })
    });
});
