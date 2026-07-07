import "server-only"
import {normalizePhoneNumber} from "@/lib/utils";

// Beem Africa SMS sender.
// Endpoint + contract per Beem docs: POST https://apisms.beem.africa/v1/send
// Basic auth = base64(api_key:secret_key). Recipients is an array so one call
// can fan out to many numbers; we use it per-owner here.

const BEEM_SEND_URL = "https://apisms.beem.africa/v1/send"

interface BeemRecipient {
    recipient_id: number
    dest_addr: string
}

interface SendSmsArgs {
    message: string
    recipients: string[]
}

interface SendSmsResult {
    ok: boolean
    response?: unknown
    error?: string
}

export async function sendSms({ message, recipients }: SendSmsArgs): Promise<SendSmsResult> {
    const apiKey = process.env.BEEM_API_KEY
    const secretKey = process.env.BEEM_SECRET_KEY
    const senderName = process.env.BEEM_SENDER_NAME

    if (!apiKey || !secretKey || !senderName) {
        return { ok: false, error: "Beem credentials are not configured" }
    }

    const dest = recipients
        .map(normalizePhoneNumber)
        .filter((n): n is string => n !== null)
        .map((n, i) => ({ recipient_id: i + 1, dest_addr: n }) satisfies BeemRecipient)

    if (dest.length === 0) {
        return { ok: false, error: "No valid recipient numbers" }
    }

    const auth = Buffer.from(`${apiKey}:${secretKey}`).toString("base64")

    try {
        const res = await fetch(BEEM_SEND_URL, {
            method: "POST",
            headers: {
                Authorization: `Basic ${auth}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                source_addr: senderName,
                schedule_time: "",
                encoding: 0,
                message,
                recipients: dest,
            }),
        })

        const body = await res.json().catch(() => null)

        if (!res.ok) {
            return { ok: false, response: body, error: `Beem responded ${res.status}` }
        }
        return { ok: true, response: body }
    } catch (e) {
        return { ok: false, error: e instanceof Error ? e.message : "SMS request failed" }
    }
}