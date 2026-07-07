import { auth } from "@/lib/auth/auth"
import { toNextJsHandler } from "better-auth/next-js";
import arcjet, {BotOptions, detectBot, EmailOptions, protectSignup, shield, slidingWindow, SlidingWindowRateLimitOptions } from "@arcjet/next"
import { NextRequest } from "next/server";
import {findIp} from "@arcjet/ip";

// This route must never be statically evaluated at build time — it initializes
// Arcjet (which validates its key on creation) and reads the session.
export const dynamic = "force-dynamic";

const botSettings = { mode: "LIVE", allow: [] } satisfies BotOptions
const restrictiveRateLimitSettings = { mode: "LIVE", max: 10, interval: "10m" } satisfies SlidingWindowRateLimitOptions<[]>
const laxRateLimitSettings = { mode: "LIVE", max: 60, interval: "1m" } satisfies SlidingWindowRateLimitOptions<[]>
const emailSettings = { mode: "LIVE", deny: ["DISPOSABLE", "INVALID", "NO_MX_RECORDS"] } satisfies EmailOptions

// Lazily create the Arcjet client on first use rather than at module load.
// Creating it at the top level runs during `next build` page-data collection,
// where ARCJET_KEY is a placeholder/absent and Arcjet throws
// "A valid API token must be provided".
//
// createArcjet is a factory so ReturnType<typeof createArcjet> preserves the
// SPECIALIZED type — including the custom "userIdOrIp" characteristic — which a
// generic ReturnType<typeof arcjet> would erase (that erasure is what made
// .protect({ userIdOrIp }) stop type-checking).
const createArcjet = () =>
    arcjet({
        key: process.env.ARCJET_KEY!,
        characteristics: ["userIdOrIp"],
        rules: [shield({ mode: "LIVE" })],
    })

let ajInstance: ReturnType<typeof createArcjet> | null = null

const getArcjet = () => {
    if (!ajInstance) ajInstance = createArcjet()
    return ajInstance
}

const authHandlers = toNextJsHandler(auth);
export const { GET } = authHandlers;

export const POST = async (request: NextRequest) => {
    const clonedRequest = request.clone()
    const decision = await checkArcJet(request)

    if (decision.isDenied()) {
        if (decision.reason.isRateLimit()) {
            return new Response(null, { status: 429 })
        } else if (decision.reason.isEmail()) {
            let message: string

            if (decision.reason.emailTypes.includes("INVALID")) {
                message = "Email address format is invalid."
            } else if (decision.reason.emailTypes.includes("DISPOSABLE")) {
                message = "Disposable email addresses are not allowed."
            } else if (decision.reason.emailTypes.includes("NO_MX_RECORDS")) {
                message = "Email domain is not valid."
            } else {
                message = "Invalid email."
            }

            return Response.json({ message }, { status: 400 })
        } else {
            return new Response(null, { status: 403 })
        }
    }

    return authHandlers.POST(clonedRequest)
}

const checkArcJet = async (request: NextRequest) => {
    const aj = getArcjet()
    const body = (await request.json()) as unknown
    const session = await auth.api.getSession({ headers: request.headers })
    const userIdOrIp = (session?.user.id ?? findIp(request)) || "127.0.0.1"

    if (request.url.endsWith("/auth/sign-up")) {
        if (body && typeof body === "object" && "email" in body && typeof body.email === "string") {
            return aj.withRule(
                protectSignup({
                    email: emailSettings,
                    bots: botSettings,
                    rateLimit: restrictiveRateLimitSettings,
                })
            ).protect(request, { email: body.email, userIdOrIp })
        } else {
            return aj
                .withRule(detectBot(botSettings))
                .withRule(slidingWindow(restrictiveRateLimitSettings))
                .protect(request, { userIdOrIp })
        }
    }

    return aj
        .withRule(detectBot(botSettings))
        .withRule(slidingWindow(laxRateLimitSettings))
        .protect(request, { userIdOrIp })
}