import "server-only"

// Beem has no delivery callback or webhook — the SMS API offers only this polling
// endpoint — so knowing whether a message arrived means asking, repeatedly.
//
//   GET https://dlrapi.beem.africa/public/v1/delivery-reports?dest_addr=..&request_id=..
//
// Note the host differs from the send endpoint (dlrapi, not apisms). Auth is the same
// Basic credentials.
const BEEM_DLR_URL = "https://dlrapi.beem.africa/public/v1/delivery-reports"

// Beem's docs: "Delivery status should be checked at least 5 minutes after submitting
// an SMS to the platform to allow time for delivery updates from mobile network
// operators." Polling sooner mostly burns requests to be told PENDING.
export const DLR_MIN_AGE_MINUTES = 5

export type DeliveryStatus = "DELIVERED" | "UNDELIVERED" | "PENDING"

interface DeliveryReportResult {
    ok: boolean
    status?: DeliveryStatus
    error?: string
}

const isDeliveryStatus = (v: unknown): v is DeliveryStatus =>
    v === "DELIVERED" || v === "UNDELIVERED" || v === "PENDING"

export async function fetchDeliveryReport(destAddr: string, requestId: string): Promise<DeliveryReportResult> {
    const apiKey = process.env.BEEM_AFRICA_API_KEY
    const secretKey = process.env.BEEM_AFRICA_SECRET_KEY

    if (!apiKey || !secretKey) {
        return { ok: false, error: "Beem credentials are not configured" }
    }

    const auth = Buffer.from(`${apiKey}:${secretKey}`).toString("base64")
    const url = `${BEEM_DLR_URL}?dest_addr=${encodeURIComponent(destAddr)}&request_id=${encodeURIComponent(requestId)}`

    try {
        const res = await fetch(url, {
            headers: {
                Authorization: `Basic ${auth}`,
                "Content-Type": "application/json",
            },
        })

        const body = await res.json().catch(() => null)

        if (!res.ok) {
            // 404 means "Invalid request_id or dest_addr" per the docs. Treated as a plain
            // failure rather than a terminal verdict: a mistyped id and a genuinely unknown
            // message are indistinguishable here, and guessing wrong would mark a real
            // message as permanently unresolvable.
            const reason = typeof body === "object" && body !== null && typeof (body as Record<string, unknown>).error === "string"
                ? (body as Record<string, string>).error
                : `Beem DLR responded ${res.status}`
            return { ok: false, error: reason }
        }

        // Documented shape is an array, one entry per destination:
        //   [{ "dest_addr": "255700000002", "status": "PENDING", "request_id": "31951" }]
        // Accept a bare object too — a single-element response arriving unwrapped is a
        // common inconsistency and costs one line to tolerate.
        const entry = Array.isArray(body) ? body[0] : body

        if (typeof entry !== "object" || entry === null) {
            return { ok: false, error: "Unrecognised delivery report body" }
        }

        const status = (entry as Record<string, unknown>).status

        if (!isDeliveryStatus(status)) {
            return { ok: false, error: `Unrecognised delivery status: ${String(status)}` }
        }

        return { ok: true, status }
    } catch (e) {
        return { ok: false, error: e instanceof Error ? e.message : "DLR request failed" }
    }
}
