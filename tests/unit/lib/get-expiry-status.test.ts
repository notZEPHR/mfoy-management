import {getExpiryStatus} from "@/lib/utils";

const NOW = new Date("2026-03-15T12:00:00Z");

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const MINUTE = 60 * 1000;

// The function reads Date.now(), so without a frozen clock every label here would
// drift and the boundary cases would be decided by how long the suite takes to run.
const inFuture = (ms: number) => new Date(NOW.getTime() + ms);

describe('getExpiryStatus', () => {
    beforeAll(() => {
        jest.useFakeTimers().setSystemTime(NOW);
    });

    afterAll(() => {
        jest.useRealTimers();
    });

    describe('already expired', () => {
        it.each([
            ["an hour ago", -HOUR],
            ["a week ago", -7 * DAY],
        ])("reports expired for a date %s", (_label, offset) => {
            expect(getExpiryStatus(inFuture(offset))).toEqual({ expired: true });
        })

        // ms <= 0, so the exact instant of expiry counts as expired rather than as
        // "expires in 1 minute".
        it('reports expired at the exact expiry instant', () => {
            expect(getExpiryStatus(NOW)).toEqual({ expired: true });
        })
    });

    describe('days remaining', () => {
        it.each([
            ["exactly one day", DAY, "Expires in 1 day"],
            ["two days", 2 * DAY, "Expires in 2 days"],
            ["thirty days", 30 * DAY, "Expires in 30 days"],
            ["just under two days", 2 * DAY - MINUTE, "Expires in 1 day"],
        ])("labels %s", (_label, offset, expected) => {
            expect(getExpiryStatus(inFuture(offset))).toEqual({
                expired: false,
                urgent: false,
                label: expected,
            });
        })
    });

    describe('hours remaining', () => {
        it.each([
            ["exactly one hour", HOUR, "Expires in 1 hour"],
            ["five hours", 5 * HOUR, "Expires in 5 hours"],
            ["just under a day", DAY - MINUTE, "Expires in 23 hours"],
        ])("labels %s as urgent", (_label, offset, expected) => {
            expect(getExpiryStatus(inFuture(offset))).toEqual({
                expired: false,
                urgent: true,
                label: expected,
            });
        })
    });

    describe('minutes remaining', () => {
        it.each([
            ["thirty minutes", 30 * MINUTE, "Expires in 30 minutes"],
            ["one minute", MINUTE, "Expires in 1 minute"],
        ])("labels %s as urgent", (_label, offset, expected) => {
            expect(getExpiryStatus(inFuture(offset))).toEqual({
                expired: false,
                urgent: true,
                label: expected,
            });
        })

        // Sub-minute remainders floor to zero, which would read as "Expires in 0
        // minutes" — the Math.max(1, ...) keeps the label truthful.
        it('never reports zero minutes', () => {
            expect(getExpiryStatus(inFuture(30 * 1000))).toMatchObject({
                label: "Expires in 1 minute",
            });
        })
    });
});
