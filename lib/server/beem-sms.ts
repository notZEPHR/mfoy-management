import "server-only"

import {normalizePhoneNumber} from "@/lib/utils";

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

// encoding: 0 below is GSM-7. Beem rejects the whole request with API_UNSUPPORTED_VALUE
// ("Special Characters(Unicode) are not supported") if the message carries any Unicode, so
// a single em dash loses the entire send. Messages interpolate org and item names typed by
// users, so fold the usual suspects down to ASCII and drop whatever is left rather than let
// one accent silently kill delivery.
const toGsmSafe = (message: string) =>
    message
        // NFKD splits "é" into "e" + a combining accent; the final strip below then drops
        // the accent, so "Café" survives as "Cafe" instead of vanishing.
        .normalize("NFKD")
        // Punctuation has no decomposition, so map it before the strip — otherwise a dash
        // would disappear rather than degrade to "-".
        .replace(/[‘’‚‛]/g, "'")
        .replace(/[“”„‟]/g, '"')
        .replace(/[‐‑‒–—―−]/g, "-")
        .replace(/…/g, "...")
        .replace(/[^\x20-\x7E\r\n]/g, "")

export async function sendSms({ message, recipients }: SendSmsArgs): Promise<SendSmsResult> {
    const apiKey = process.env.BEEM_AFRICA_API_KEY
    const secretKey = process.env.BEEM_AFRICA_SECRET_KEY
    const senderName = process.env.BEEM_AFRICA_SENDER_NAME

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
    const payload = {
        source_addr: senderName,
        message: toGsmSafe(message),
        encoding: 0,
        recipients: dest
    }

    try {
        const res = await fetch(BEEM_SEND_URL, {
            method: "POST",
            headers: {
                Authorization: `Basic ${auth}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
        })

        const body = await res.json().catch(() => null)

        if (!res.ok) {
            console.error("Beem SMS request failed", body)
            return { ok: false, response: body, error: `Beem responded ${res.status}` }
        }
        return { ok: true, response: body }
    } catch (e) {
        return { ok: false, error: e instanceof Error ? e.message : "SMS request failed" }
    }
}
