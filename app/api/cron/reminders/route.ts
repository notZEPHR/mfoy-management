import { NextRequest, NextResponse } from "next/server"
import { verifySignatureAppRouter } from "@upstash/qstash/nextjs"
import { getItemsNeedingReminder, markReminded } from "@/lib/dal/lodge/items"
import { getOrgOwner } from "@/lib/dal/organization"
import { sendSms } from "@/lib/server/beem-sms"

// QStash calls this daily. It:
//   1. pulls every active item across all orgs that is low or due-soon
//   2. groups them per org
//   3. looks up each org's owner + phone
//   4. composes a short digest and SMSes the owner via Beem
//   5. stamps lastRemindedAt so a same-day re-run will double-send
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

    return `${orgName}: ${named} supply item${named === 1 ? "" : "s"} need attention. ${parts.join(". ")}${tail}. — Archispace`
}

async function handler(_req: NextRequest) {
    const rows = await getItemsNeedingReminder()

    if (rows.length === 0) {
        return NextResponse.json({ ok: true, orgsNotified: 0, message: "nothing due" })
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
    const failures: { organizationId: string; reason: string }[] = []

    for (const [organizationId, items] of byOrg) {
        const owner = await getOrgOwner(organizationId)

        if (!owner?.phoneNumber) {
            failures.push({ organizationId, reason: "no owner phone" })
            continue
        }

        const digest = composeDigest("Your lodge", items)

        const result = await sendSms({
            message: digest,
            recipients: [owner.phoneNumber],
        })

        if (result.ok) {
            orgsNotified++
            remindedIds.push(...items.map((i) => i.id))
        } else {
            failures.push({ organizationId, reason: result.error ?? "sms failed" })
        }
    }

    await markReminded(remindedIds)

    return NextResponse.json({
        ok: true,
        orgsNotified,
        itemsReminded: remindedIds.length,
        failures,
    })
}

export const POST = verifySignatureAppRouter(handler, {
    devMode: process.env.QSTASH_DEV === "true",
})