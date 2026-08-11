import { NextRequest, NextResponse } from "next/server"
import { verifySignatureAppRouter } from "@upstash/qstash/nextjs"
import { getItemsNeedingReminder, markReminded } from "@/lib/dal/lodge/items"
import { expireLapsedReservations } from "@/lib/dal/lodge/bookings"
import { notifyOverdueInvoices } from "@/lib/dal/hardware/invoices"
import { getOrgOwner } from "@/lib/dal/organization"
import { startCronRun, finishCronRun } from "@/lib/dal/cron-runs"
import { recordSubmissions } from "@/lib/dal/sms-deliveries"
import { sendSms } from "@/lib/server/beem-sms"
import { normalizePhoneNumber } from "@/lib/utils"

// QStash calls this daily. It:
//   1. pulls every active item across all orgs that is low or due-soon
//   2. groups them per org
//   3. looks up each org's owner + phone
//   4. composes a short digest and SMSes the owner via Beem
//   5. stamps lastRemindedAt so a same-day re-run won't double-send
//
// No session here — the request is authenticated by QStash's signature, and the
// owner is derived from the membership table, not any passed-in role.

type ReminderItem = Awaited<ReturnType<typeof getItemsNeedingReminder>>[number]

// SMS bills per ~160-char segment, so keep the digest tight. Cap the number of
// named items; summarize the rest as "+N more".
const MAX_NAMED_ITEMS = 4

function composeDigest(orgName: string, items: ReminderItem[]): string {
    const low = items.filter((i) => i.isLowStock)
    const due = items.filter((i) => i.isDueSoon && !i.isLowStock)

    const parts: string[] = []

    for (const i of low.slice(0, MAX_NAMED_ITEMS)) {
        parts.push(`${i.name} low (${i.units} left)`)
    }
    for (const i of due.slice(0, Math.max(0, MAX_NAMED_ITEMS - parts.length))) {
        parts.push(`${i.name} due for replacement`)
    }

    const named = low.length + due.length
    const shown = parts.length
    const remainder = named - shown
    const tail = remainder > 0 ? `, +${remainder} more` : ""

    // ASCII only. encoding: 0 is GSM-7 and Beem rejects the whole request with
    // API_UNSUPPORTED_VALUE on any Unicode char — an em dash here silently killed
    // every digest.
    return `${orgName}: ${named} supply item${named === 1 ? "" : "s"} need attention. ${parts.join(". ")}${tail}. - Archispace`
}

// Opens the audit row before any work, so a crash below is still recorded. Vercel's
// free plan expires function logs within hours, making this table the only durable
// answer to "what did the 08:00 run actually do?".
//
// The row is opened outside the try: if startCronRun itself throws, the database is
// unreachable and there is nowhere to record anything anyway — better to fail loudly
// and let QStash retry than to run the reminders untracked.
async function handler(_req: NextRequest) {
    const runId = await startCronRun("reminders")

    try {
        return await runReminders(runId)
    } catch (err) {
        // Recorded, then rethrown — the audit row must not swallow the failure, or
        // QStash sees a 200 and never retries.
        await finishCronRun(runId, { error: err instanceof Error ? err.message : String(err) })
        throw err
    }
}

async function runReminders(runId: string) {
    // Data hygiene, independent of the SMS digest: flip reservations whose stay
    // window has fully passed without a check-in to "no-show". Idempotent, so a
    // QStash retry of this run never double-processes anything.
    const reservationsExpired = await expireLapsedReservations()
    if (reservationsExpired > 0) {
        console.log(`[reminders] expired ${reservationsExpired} lapsed reservation(s) to no-show`)
    }

    // Same idea for hardware invoices: flag any that just went overdue while unpaid and
    // notify the org once. Idempotent (stamped), so a retry never double-notifies.
    const overdueInvoicesFlagged = await notifyOverdueInvoices()
    if (overdueInvoicesFlagged > 0) {
        console.log(`[reminders] flagged ${overdueInvoicesFlagged} overdue invoice(s)`)
    }

    const rows = await getItemsNeedingReminder()

    // Recorded explicitly rather than returning early untracked: "found 0" and
    // "never ran" look identical otherwise, which is exactly the ambiguity this
    // table exists to remove.
    if (rows.length === 0) {
        await finishCronRun(runId, { itemsFound: 0, detail: { reservationsExpired, overdueInvoicesFlagged } })
        return NextResponse.json({ ok: true, orgsNotified: 0, reservationsExpired, overdueInvoicesFlagged, message: "nothing due" })
    }

    // Group by org.
    const byOrg = new Map<string, ReminderItem[]>()
    for (const row of rows) {
        const list = byOrg.get(row.organizationId) ?? []
        list.push(row)
        byOrg.set(row.organizationId, list)
    }

    const remindedIds: string[] = []
    let orgsNotified = 0
    // retryable separates "Beem rejected us / was down" (worth another attempt) from
    // "this org has no owner phone" (config gap — retrying it forever just buries the
    // signal under red runs).
    const failures: { organizationId: string; reason: string; retryable: boolean }[] = []
    // Submission receipts, written to sms_delivery so the delivery poller can later ask
    // Beem whether each message actually arrived. Captured here because (dest_addr,
    // request_id) is the DLR lookup key and neither is recoverable after the run.
    const submissions: {
        cronRunId: string
        organizationId: string
        requestId: string
        destAddr: string
        submitCode?: number
    }[] = []

    for (const [organizationId, items] of byOrg) {
        const owner = await getOrgOwner(organizationId)

        // Check the number up front rather than letting sendSms reject it: a missing or
        // malformed phone is a config gap no retry can fix, and misfiling it as retryable
        // would put the run in a permanent red-and-retrying state.
        if (!owner?.phoneNumber || normalizePhoneNumber(owner.phoneNumber) === null) {
            failures.push({ organizationId, reason: "no valid owner phone", retryable: false })
            continue
        }

        const digest = composeDigest(owner.organizationName, items)

        const result = await sendSms({
            message: digest,
            recipients: [owner.phoneNumber],
        })

        // Only accepted submissions get a delivery report — Beem has nothing to report on
        // a message it rejected. Tracking those would just accumulate rows that poll to a
        // 404 forever, so a rejection is recorded in `failures` and nowhere else.
        if (result.ok && result.requestId !== undefined) {
            for (const destAddr of result.recipients ?? []) {
                submissions.push({
                    cronRunId: runId,
                    organizationId,
                    requestId: String(result.requestId),
                    destAddr,
                    submitCode: result.code,
                })
            }
        }

        if (result.ok) {
            orgsNotified++
            remindedIds.push(...items.map((i) => i.id))
        } else {
            failures.push({ organizationId, reason: result.error ?? "sms failed", retryable: true })
        }
    }

    await markReminded(remindedIds)
    await recordSubmissions(submissions)

    if (failures.length > 0) {
        console.error("[reminders] digest delivery failures", failures)
    }

    const body = {
        ok: failures.length === 0,
        orgsNotified,
        itemsReminded: remindedIds.length,
        reservationsExpired,
        overdueInvoicesFlagged,
        failures,
    }

    await finishCronRun(runId, {
        itemsFound: rows.length,
        orgsNotified,
        itemsReminded: remindedIds.length,
        failures,
        detail: { reservationsExpired, overdueInvoicesFlagged },
    })

    // A delivery failure means the owner never got the digest, so the run did not do its
    // job — say so with a non-2xx. QStash then retries and the run shows red instead of a
    // green tick hiding an empty `failures` array nobody reads. Retrying is only safe
    // because of the lastRemindedAt cooldown: orgs that were reminded are stamped and get
    // skipped, so a retry re-sends to the failures alone rather than spamming everyone.
    if (failures.some((f) => f.retryable)) {
        return NextResponse.json(body, { status: 500 })
    }

    return NextResponse.json(body)
}

export const POST = verifySignatureAppRouter(handler)