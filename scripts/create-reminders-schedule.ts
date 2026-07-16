/**
 * Creates (or updates) the daily reminders schedule in QStash.
 *
 * Idempotent: the fixed scheduleId means re-running updates the existing
 * schedule instead of stacking duplicates.
 *
 * Run once per environment, after deploying:
 *   pnpm dlx tsx --env-file=.env.production scripts/create-reminders-schedule.ts
 *
 * Requires a real QSTASH_TOKEN and a publicly reachable NEXT_PUBLIC_APP_URL —
 * QStash's cloud scheduler cannot call localhost.
 */

import "dotenv/config"
import { Client } from "@upstash/qstash"

const SCHEDULE_ID = "lodge-reminders-daily"

// QStash evaluates crons in UTC and this SDK exposes no timezone option, so the
// offset is baked in: EAT is UTC+3 year-round (no DST), making 05:00 UTC = 08:00
// in Dar es Salaam. Override with REMINDERS_CRON — also UTC.
const CRON = process.env.REMINDERS_CRON ?? "0 5 * * *"

const appUrl = process.env.NEXT_PUBLIC_APP_URL
const token = process.env.QSTASH_TOKEN

async function main() {
    if (!token) throw new Error("QSTASH_TOKEN is required")
    if (!appUrl) throw new Error("NEXT_PUBLIC_APP_URL is required")

    // A schedule pointing at localhost is accepted by QStash but silently never
    // delivers, which is indistinguishable from "the feature is broken".
    if (/localhost|127\.0\.0\.1/.test(appUrl)) {
        throw new Error(
            `NEXT_PUBLIC_APP_URL is "${appUrl}". The schedule needs a public URL — deploy first.`,
        )
    }
    if (process.env.QSTASH_DEV === "true") {
        throw new Error("QSTASH_DEV=true — unset it. Schedules must be created against real QStash.")
    }

    const client = new Client({ token })
    const destination = `${appUrl.replace(/\/$/, "")}/api/cron/reminders`

    const { scheduleId } = await client.schedules.create({
        destination,
        scheduleId: SCHEDULE_ID,
        cron: CRON,
        method: "POST",
        retries: 3,
    })

    console.log(`Schedule "${scheduleId}" -> ${destination}`)
    console.log(`Cron "${CRON}" (UTC) — fires 3h later in EAT\n`)

    const schedules = await client.schedules.list()
    console.table(
        schedules.map((s) => ({
            id: s.scheduleId,
            cron: s.cron,
            destination: s.destination,
        })),
    )
}

main().catch((error) => {
    console.error("Failed to create schedule:", error)
    process.exit(1)
})
