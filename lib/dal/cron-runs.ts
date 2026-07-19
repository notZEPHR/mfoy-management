import {cronRun} from "@/drizzle/schema/cron-run-schema";
import {db} from "@/drizzle";
import {eq} from "drizzle-orm";

type CronRunResult = {
    itemsFound?: number;
    orgsNotified?: number;
    itemsReminded?: number;
    failures?: { organizationId: string; reason: string; retryable: boolean }[];
    detail?: Record<string, unknown>;
    error?: string;
};

// Opens a run row immediately so a handler that dies mid-flight still leaves a
// trace (a row with no finishedAt), rather than vanishing the way a single
// write-at-the-end would.
export const startCronRun = async (job: string) => {
    const [row] = await db
        .insert(cronRun)
        .values({ job })
        .returning({ id: cronRun.id });
    if (!row) throw new Error("failed to open cron run row");
    return row.id;
};

export const finishCronRun = async (id: string, result: CronRunResult) => {
    await db
        .update(cronRun)
        .set({
            ...result,
            failures: result.failures?.length ? result.failures : null,
            finishedAt: new Date(),
        })
        .where(eq(cronRun.id, id));
};
