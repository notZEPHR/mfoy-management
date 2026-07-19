import {smsDelivery} from "@/drizzle/schema/sms-delivery-schema";
import {db} from "@/drizzle";
import {and, asc, eq, gt, isNull, lt, or, sql} from "drizzle-orm";

type NewSmsDelivery = typeof smsDelivery.$inferInsert;

export const recordSubmissions = async (rows: NewSmsDelivery[]) => {
    if (rows.length === 0) return;
    await db.insert(smsDelivery).values(rows);
};

// Messages still worth asking Beem about. Three bounds, each closing off a way the
// poller could otherwise spin forever:
//   - minAgeMinutes: Beem asks for a 5-minute grace before the first check
//   - maxAgeHours:   a message stuck PENDING for a day is not going to resolve
//   - maxChecks:     bounds the work per message regardless of the age window
export const getDeliveriesToCheck = async (opts: {
    minAgeMinutes: number
    maxAgeHours: number
    maxChecks: number
    limit: number
}) => {
    return db
        .select({
            id: smsDelivery.id,
            requestId: smsDelivery.requestId,
            destAddr: smsDelivery.destAddr,
            checkCount: smsDelivery.checkCount,
        })
        .from(smsDelivery)
        .where(
            and(
                // Null status = never polled. PENDING = polled, not yet resolved.
                or(isNull(smsDelivery.status), eq(smsDelivery.status, "PENDING")),
                // `now() AT TIME ZONE 'UTC'`, not bare `now()`: submitted_at is a
                // timestamp *without* time zone holding UTC (drizzle writes toISOString
                // and reads back as +0000), so comparing it against a timestamptz would
                // lean on the server's session timezone to line the two up.
                lt(smsDelivery.submittedAt, sql`(now() AT TIME ZONE 'UTC') - make_interval(mins => ${opts.minAgeMinutes})`),
                gt(smsDelivery.submittedAt, sql`(now() AT TIME ZONE 'UTC') - make_interval(hours => ${opts.maxAgeHours})`),
                lt(smsDelivery.checkCount, opts.maxChecks),
            ),
        )
        .orderBy(asc(smsDelivery.submittedAt))
        .limit(opts.limit);
};

// checkCount is incremented on every attempt, including failed lookups — otherwise a
// message whose DLR call keeps erroring would be retried without limit.
export const markDeliveryChecked = async (id: string, status: string | null) => {
    await db
        .update(smsDelivery)
        .set({
            ...(status !== null ? { status } : {}),
            lastCheckedAt: new Date(),
            checkCount: sql`${smsDelivery.checkCount} + 1`,
        })
        .where(eq(smsDelivery.id, id));
};
