'use client'

import { useCallback, useEffect, useRef, useState } from "react"

interface UseIdleWarningOptions {
    idleBeforeWarning?: number   // ms of inactivity before the dialog shows
    warningDuration?: number     // ms the countdown runs before logout
    onTimeout: () => void        // called when countdown hits zero
    onStayActive?: () => void    // called when user clicks "Stay signed in"
    enabled?: boolean            // disable when logged out
}

export function useIdleWarning({
                                   idleBeforeWarning = 59 * 60 * 1000,
                                   warningDuration = 60 * 1000,
                                   onTimeout,
                                   onStayActive,
                                   enabled = true,
                               }: UseIdleWarningOptions) {
    const [showWarning, setShowWarning] = useState(false)
    const [secondsLeft, setSecondsLeft] = useState(Math.floor(warningDuration / 1000))

    const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
    const countdownTimer = useRef<ReturnType<typeof setInterval> | null>(null)
    const showWarningRef = useRef(showWarning)
    showWarningRef.current = showWarning

    const onTimeoutRef = useRef(onTimeout)
    onTimeoutRef.current = onTimeout
    const onStayActiveRef = useRef(onStayActive)
    onStayActiveRef.current = onStayActive

    const clearTimers = useCallback(() => {
        if (idleTimer.current) clearTimeout(idleTimer.current)
        if (countdownTimer.current) clearInterval(countdownTimer.current)
    }, [])

    const startWarning = useCallback(() => {
        setShowWarning(true)
        setSecondsLeft(Math.floor(warningDuration / 1000))
        countdownTimer.current = setInterval(() => {
            setSecondsLeft((s) => {
                if (s <= 1) {
                    if (countdownTimer.current) clearInterval(countdownTimer.current)
                    onTimeoutRef.current()
                    return 0
                }
                return s - 1
            })
        }, 1000)
    }, [warningDuration])

    const resetIdle = useCallback(() => {
        if (showWarningRef.current) return
        if (idleTimer.current) clearTimeout(idleTimer.current)
        idleTimer.current = setTimeout(startWarning, idleBeforeWarning)
    }, [idleBeforeWarning, startWarning])

    const stayActive = useCallback(() => {
        clearTimers()
        setShowWarning(false)
        onStayActiveRef.current?.()
        resetIdle()
    }, [clearTimers, resetIdle])

    useEffect(() => {
        if (!enabled) {
            clearTimers()
            setShowWarning(false)
            return
        }

        const events = ["mousedown", "keydown", "scroll", "touchstart", "mousemove"]
        const handler = () => resetIdle()
        events.forEach((e) => window.addEventListener(e, handler, { passive: true }))
        resetIdle()

        return () => {
            events.forEach((e) => window.removeEventListener(e, handler))
            clearTimers()
        }
    }, [enabled])

    return { showWarning, secondsLeft, stayActive }
}