'use client'

import { useRouter } from "next/navigation"
import { useCallback } from "react"
import { useIdleWarning } from "@/lib/hooks/use-idle-warning"
import IdleWarningDialog from "@/components/idle-warning-dialog"
import {authClient} from "@/lib/auth/auth-client";

export function IdleProvider({ children }: { children: React.ReactNode }) {
    const router = useRouter()

    // pull session so we only run the timer when logged in
    const { data: session } = authClient.useSession()

    const signOut = useCallback(async () => {
        await authClient.signOut()
        router.push("/sign-in")
    }, [router])

    const refreshSession = useCallback(async () => {
        // hitting the server with an authenticated call bumps the session
        // when updateAge has elapsed. Force a fresh fetch (skip the cookie cache).
        await authClient.getSession({ query: { disableCookieCache: true } })
    }, [])

    const { showWarning, secondsLeft, stayActive } = useIdleWarning({
        idleBeforeWarning: 59 * 60 * 1000,
        warningDuration: 60 * 1000,
        onTimeout: signOut,
        onStayActive: refreshSession,
        enabled: !!session,
    })

    return (
        <>
            {children}
            <IdleWarningDialog
                open={showWarning}
                secondsLeft={secondsLeft}
                onStayActive={stayActive}
                onSignOut={signOut}
            />
        </>
    )
}