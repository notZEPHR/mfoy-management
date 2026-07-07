/**
 * Dev-only: fires the reminders cron route on demand through the QStash local
 * dev server, so the full signed request -> signature verification path runs
 * exactly as it will in production.
 *
 * Prereqs:
 *   - QSTASH_DEV=true in .env.local (SDK auto-downloads + runs the dev server)
 *   - Next dev server running on :3000
 *
 * Run:
 *   npx tsx scripts/trigger-reminders.ts
 *   (or: npx ts-node scripts/trigger-reminders.ts)
 *
 * With QSTASH_DEV=true the Client picks up dev mode from env — no baseUrl needed.
 * The dev server signs the request; your route's verifySignatureAppRouter (also
 * in devMode) validates it.
 */

import "dotenv/config"
import { Client } from "@upstash/qstash"

const ROUTE_URL =
    `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/api/cron/reminders`

async function main() {
    // In dev mode the token is supplied by the dev server; QSTASH_TOKEN can be
    // any non-empty value locally. In prod this would be your real token.
    const client = new Client({ token: process.env.QSTASH_TOKEN ?? "dev" })

    const res = await client.publishJSON({
        url: ROUTE_URL,
        // no body needed; the route reads everything from the DB
    })

    console.log("Published to reminders route:", res)
}

main().catch((err) => {
    console.error("Failed to trigger reminders:", err)
    process.exit(1)
})