import {index, integer, pgTable, text, timestamp, uuid} from "drizzle-orm/pg-core";
import {organization} from "@/drizzle/schema/auth-schema";
import {cronRun} from "@/drizzle/schema/cron-run-schema";

// One row per SMS handed to Beem, tracking it from submission to its eventual
// delivery status.
//
// This exists because Beem's send endpoint only reports *submission* — an HTTP 200
// with code 100 means "accepted for processing", not "the handset received it".
// Whether it actually arrived shows up minutes later, and only if you go and ask:
// there is no callback or webhook in Beem's SMS API, so the status has to be polled
// from https://dlrapi.beem.africa, keyed by (dest_addr, request_id). Both of those
// are captured here at submission time, since neither is recoverable afterwards.
//
// A table rather than a jsonb blob on cron_run because the status is *mutable* —
// PENDING today, DELIVERED or UNDELIVERED on the next poll — and read-modify-writing
// a whole array to flip one entry invites lost updates between overlapping runs.
export const smsDelivery = pgTable(
    "sms_delivery",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        // The run that submitted this message. Nullable so a send from outside a cron
        // (a manual trigger, a future transactional SMS) can still be tracked.
        cronRunId: uuid("cron_run_id").references(() => cronRun.id, { onDelete: "set null" }),
        organizationId: text("organization_id")
            .notNull()
            .references(() => organization.id, { onDelete: "cascade" }),
        // Beem's transaction id. Text, not integer: the send response returns it as a
        // number but the delivery-report API echoes it as a string, and coercing between
        // the two is a needless way to lose a lookup.
        requestId: text("request_id").notNull(),
        // Normalized MSISDN exactly as submitted — the DLR lookup will not match otherwise.
        destAddr: text("dest_addr").notNull(),
        // Beem's submission code (100 = accepted). Kept because a rejected submission
        // never gets a delivery report at all, and this distinguishes that case from
        // "accepted but never arrived".
        submitCode: integer("submit_code"),
        // UNDELIVERED | PENDING | DELIVERED, per Beem's delivery-report API. Null until
        // the first poll. Note the API carries no reason or error code alongside this —
        // UNDELIVERED is as much detail as Beem will ever give, and diagnosing *why*
        // means asking their support with this request_id.
        status: text("status"),
        submittedAt: timestamp("submitted_at").defaultNow().notNull(),
        lastCheckedAt: timestamp("last_checked_at"),
        // Bounds the polling: a message that never leaves PENDING must not be re-polled
        // forever.
        checkCount: integer("check_count").default(0).notNull(),
    },
    (table) => [
        // Drives the poller's "what still needs checking" scan.
        index("sms_delivery_status_submittedAt_idx").on(table.status, table.submittedAt),
        index("sms_delivery_organizationId_idx").on(table.organizationId),
    ],
)
