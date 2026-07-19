import {index, integer, jsonb, pgTable, text, timestamp, uuid} from "drizzle-orm/pg-core";

// Audit trail for scheduled (QStash) runs. Vercel's free plan drops function logs
// after a few hours, so a run that fired at 08:00 is unexplainable by lunchtime.
// This table is the durable record: every run writes exactly one row, including
// the no-op "nothing was due" case, so a *missing* row means the handler never
// reached its own bookkeeping — a crash, a bad signature, or a request that never
// arrived — rather than "it ran and did nothing".
//
// Not org-scoped: a single run spans every org.
export const cronRun = pgTable(
    "cron_run",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        // Which scheduled job this was, e.g. "reminders". Free text rather than an
        // enum so adding a job doesn't need a migration.
        job: text("job").notNull(),
        startedAt: timestamp("started_at").defaultNow().notNull(),
        finishedAt: timestamp("finished_at"),
        // Rows the query matched, before any send was attempted. Distinguishes
        // "nothing was due" (0) from "everything failed to send" (>0, notified 0).
        itemsFound: integer("items_found").default(0).notNull(),
        orgsNotified: integer("orgs_notified").default(0).notNull(),
        itemsReminded: integer("items_reminded").default(0).notNull(),
        // Same shape the handler returns: { organizationId, reason, retryable }[].
        failures: jsonb("failures").$type<{ organizationId: string; reason: string; retryable: boolean }[]>(),
        // Free-form per-job counters, for jobs whose interesting numbers are not the
        // reminder-shaped columns above (the delivery poller reports checked/delivered/
        // undelivered here). Submission receipts deliberately do *not* live here — they
        // are rows in sms_delivery, because their status changes after the run ends.
        detail: jsonb("detail").$type<Record<string, unknown>>(),
        // Set only when the handler threw. A row with an error and a null
        // finishedAt is a run that died partway.
        error: text("error"),
    },
    (table) => [
        index("cron_run_job_startedAt_idx").on(table.job, table.startedAt),
    ],
)
