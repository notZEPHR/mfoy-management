import {readBeemBody} from "@/lib/utils";

// Beem answers a rejection with HTTP 200 and a non-100 code, so the transport status
// says nothing and these four fields are the only signal. The body is untyped JSON
// from a third party: a shape change upstream must degrade to `undefined`, never throw
// inside a cron handler.
describe('readBeemBody', () => {
    describe('non-object bodies', () => {
        it.each([
            ["null", null],
            ["undefined", undefined],
            ["a string", "Message Submitted Successfully"],
            ["a number", 100],
            ["a boolean", true],
        ])("returns an empty object for %s", (_label, input) => {
            expect(readBeemBody(input)).toEqual({});
        })
    });

    describe('a successful submission', () => {
        // The documented success body.
        const body = {
            successful: true,
            request_id: 31951,
            code: 100,
            message: "Message Submitted Successfully",
        };

        it('extracts every field', () => {
            expect(readBeemBody(body)).toEqual({
                requestId: 31951,
                code: 100,
                successful: true,
                message: "Message Submitted Successfully",
            });
        })
    });

    describe('request_id typing', () => {
        // The send endpoint returns it as a number, the delivery-report API echoes it
        // as a string. Both are legitimate and both must survive.
        it.each([
            ["a number", 31951, 31951],
            ["a string", "31951", "31951"],
        ])("keeps request_id when it is %s", (_label, input, expected) => {
            expect(readBeemBody({ request_id: input }).requestId).toBe(expected);
        })

        it.each([
            ["an object", { id: 1 }],
            ["an array", [31951]],
            ["null", null],
            ["missing", undefined],
        ])("drops request_id when it is %s", (_label, input) => {
            expect(readBeemBody({ request_id: input }).requestId).toBeUndefined();
        })
    });

    describe('code typing', () => {
        it('keeps a numeric code', () => {
            expect(readBeemBody({ code: 102 }).code).toBe(102);
        })

        it('drops a stringified code', () => {
            expect(readBeemBody({ code: "100" }).code).toBeUndefined();
        })
    });

    describe('rejection bodies', () => {
        it.each([
            ["invalid phone number", 101],
            ["insufficient balance", 102],
            ["unsupported characters", 110],
            ["invalid sender id", 111],
            ["invalid authentication", 120],
        ])("surfaces code %s (%s)", (_label, code) => {
            expect(readBeemBody({ successful: false, code }).code).toBe(code);
        })

        it('reports successful:false', () => {
            expect(readBeemBody({ successful: false }).successful).toBe(false);
        })
    });

    describe('partial and unexpected bodies', () => {
        it('returns all fields undefined for an empty object', () => {
            expect(readBeemBody({})).toEqual({
                requestId: undefined,
                code: undefined,
                successful: undefined,
                message: undefined,
            });
        })

        it('ignores fields it does not know about', () => {
            expect(readBeemBody({ code: 100, valid: 1, invalid: 0 })).toEqual({
                requestId: undefined,
                code: 100,
                successful: undefined,
                message: undefined,
            });
        })

        // An array is an object to `typeof`, so it reaches the field extraction rather
        // than the early return. Every lookup misses and the result is harmless.
        it('yields undefined fields for an array', () => {
            expect(readBeemBody([{ code: 100 }])).toEqual({
                requestId: undefined,
                code: undefined,
                successful: undefined,
                message: undefined,
            });
        })
    });
});
