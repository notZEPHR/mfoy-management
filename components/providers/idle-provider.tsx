'use client'

import { useRouter } from "next/navigation"
import { useCallback, useState } from "react"
import { useIdleWarning } from "@/lib/hooks/use-idle-warning"
import IdleWarningDialog from "@/components/idle-warning-dialog"
import {authClient} from "@/lib/auth/auth-client";
import {useAuth} from "@/lib/context/auth-context";
import { toast } from "sonner"
import ArchispaceLoader from "@/components/archispace-loader";

export function IdleProvider({ children }: { children: React.ReactNode }) {
    const router = useRouter()
    const [signingOut, setSigningOut] = useState<boolean>(false)

    // pull session so we only run the timer when logged in
    const { session, isPending } = useAuth()

    const signOut = useCallback(async () => {
        setSigningOut(true)
        try {
            await authClient.signOut()
            router.push("/sign-in")
        } catch (error) {
            setSigningOut(false)
            toast.error("Failed to log out. Try again.")
        }
    }, [router])

    const refreshSession = useCallback(async () => {
        // hitting the server with an authenticated call bumps the session
        // when updateAge has elapsed. Force a fresh fetch (skip the cookie cache).
        await authClient.getSession({ query: { disableCookieCache: true } })
    }, [])

    const { showWarning, secondsLeft, stayActive } = useIdleWarning({
        idleBeforeWarning: 55 * 60 * 1000,
        warningDuration: 60 * 1000,
        onTimeout: signOut,
        onStayActive: refreshSession,
        enabled: !isPending && !!session,
    })

    if (signingOut) {
        return (
            <ArchispaceLoader text="Signing out"/>
        )
    }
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