import { NextRequest, NextResponse } from "next/server"
import { verifySignatureAppRouter } from "@upstash/qstash/nextjs"
import { getDeliveriesToCheck, markDeliveryChecked } from "@/lib/dal/sms-deliveries"
import { startCronRun, finishCronRun } from "@/lib/dal/cron-runs"
import { DLR_MIN_AGE_MINUTES, fetchDeliveryReport } from "@/lib/server/beem-dlr"

// Second half of the SMS pipeline. The reminders job only learns that Beem *accepted*
// a message; whether it reached the handset appears minutes later in a delivery report,
// and Beem has no webhook, so it has to be polled.
//
// Runs on its own QStash schedule, offset after the reminders run. Each pass asks Beem
// about every message still unresolved, and writes the answer back to sms_delivery.
//
// Same authentication story as the reminders route: no session, the QStash signature is
// the credential.

// A message that has not resolved within a day never will — mobile operators expire
// undelivered messages well inside that window.
const MAX_AGE_HOURS = 24
// Bounds repeated polling of a message that stays PENDING.
const MAX_CHECKS = 8
// Caps the work per invocation so the function cannot run past its timeout on a backlog.
// Leftovers are simply picked up by the next pass — oldest first.
const BATCH_LIMIT = 100

async function handler(_req: NextRequest) {
    const runId = await startCronRun("delivery-reports")

    try {
        return await pollDeliveryReports(runId)
    } catch (err) {
        await finishCronRun(runId, { error: err instanceof Error ? err.message : String(err) })
        throw err
    }
}

async function pollDeliveryReports(runId: string) {
    const pending = await getDeliveriesToCheck({
        minAgeMinutes: DLR_MIN_AGE_MINUTES,
        maxAgeHours: MAX_AGE_HOURS,
        maxChecks: MAX_CHECKS,
        limit: BATCH_LIMIT,
    })

    if (pending.length === 0) {
        await finishCronRun(runId, { itemsFound: 0 })
        return NextResponse.json({ ok: true, checked: 0, message: "nothing to check" })
    }

    let delivered = 0
    let undelivered = 0
    let stillPending = 0
    const lookupErrors: { requestId: string; reason: string }[] = []

    for (const row of pending) {
        const report = await fetchDeliveryReport(row.destAddr, row.requestId)

        if (!report.ok) {
            // Still counts as a check — see markDeliveryChecked — so a permanently failing
            // lookup ages out via MAX_CHECKS instead of being retried forever.
            lookupErrors.push({ requestId: row.requestId, reason: report.error ?? "lookup failed" })
            await markDeliveryChecked(row.id, null)
            continue
        }

        if (report.status === "DELIVERED") delivered++
        else if (report.status === "UNDELIVERED") undelivered++
        else stillPending++

        await markDeliveryChecked(row.id, report.status ?? null)
    }

    // Loud on purpose. UNDELIVERED is the failure that prompted this whole job, and it is
    // invisible everywhere else: the send returned 200, the digest looked sent, and the
    // owner simply never got a text. Beem exposes no reason code alongside the status, so
    // this line plus the request_id is what a support ticket gets built from.
    if (undelivered > 0) {
        console.error("[delivery-reports] undelivered messages", { runId, undelivered })
    }

    if (lookupErrors.length > 0) {
        console.error("[delivery-reports] lookup failures", lookupErrors)
    }

    await finishCronRun(runId, {
        itemsFound: pending.length,
        detail: { checked: pending.length, delivered, undelivered, stillPending, lookupErrors },
    })

    // Deliberately 200 even when messages came back UNDELIVERED. The poll itself
    // succeeded, and a retry would re-ask Beem a question already answered — the status
    // is terminal, not transient. Returning 500 here would put the schedule in a
    // permanent red-and-retrying state over a condition no retry can change.
    return NextResponse.json({
        ok: true,
        checked: pending.length,
        delivered,
        undelivered,
        stillPending,
        lookupErrors: lookupErrors.length,
    })
}

export const POST = verifySignatureAppRouter(handler)
