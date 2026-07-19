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
    // Beem's handle for the submission. The dashboard and the delivery-report API key
    // off this, so it is the only way to tie a row there back to a run here — worth
    // returning even when the submission failed.
    requestId?: string | number
    // Beem's own status code for the submission; 100 is "accepted".
    code?: number
    // The normalized numbers actually submitted. The delivery-report endpoint is keyed by
    // (dest_addr, request_id), and it wants the same normalized form that was sent — so
    // return it rather than making callers re-derive it and risk a mismatch.
    recipients?: string[]
}

// Beem answers a successful submission with HTTP 200 and a body like
//   { successful: true, request_id: 1234, code: 100, message: "Message Submitted Successfully" }
// but it also answers *rejections* with HTTP 200 and a non-100 code, so the transport
// status alone says nothing. Pull the fields out defensively: the body is untyped JSON
// and a shape change upstream must not throw in a cron handler.
const readBeemBody = (body: unknown) => {
    if (typeof body !== "object" || body === null) return {}
    const b = body as Record<string, unknown>
    return {
        requestId: typeof b.request_id === "string" || typeof b.request_id === "number" ? b.request_id : undefined,
        code: typeof b.code === "number" ? b.code : undefined,
        successful: typeof b.successful === "boolean" ? b.successful : undefined,
        message: typeof b.message === "string" ? b.message : undefined,
    }
}

// Accepted-for-delivery code. Anything else Beem returns is a rejection.
const BEEM_SUBMIT_OK = 100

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

    const submitted = dest.map((d) => d.dest_addr)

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
        const { requestId, code, successful, message } = readBeemBody(body)

        if (!res.ok) {
            console.error("Beem SMS request failed", body)
            return { ok: false, response: body, error: `Beem responded ${res.status}`, requestId, code, recipients: submitted }
        }

        // Only call it a failure on *positive* evidence of rejection. An unrecognised or
        // unparseable body stays a success on purpose: a false failure makes the handler
        // return 500, QStash retries, and because lastRemindedAt was never stamped the
        // owner gets the digest twice. Silence is the safer read than a double-send.
        const rejected = successful === false || (code !== undefined && code !== BEEM_SUBMIT_OK)

        if (rejected) {
            console.error("Beem SMS rejected", body)
            return {
                ok: false,
                response: body,
                error: message ?? `Beem rejected the message (code ${code ?? "unknown"})`,
                requestId,
                code,
                recipients: submitted,
            }
        }

        // Accepted for delivery — which is not the same as delivered. Whether the handset
        // ever received it only shows up later in a delivery report, keyed by requestId.
        return { ok: true, response: body, requestId, code, recipients: submitted }
    } catch (e) {
        return { ok: false, error: e instanceof Error ? e.message : "SMS request failed" }
    }
}
