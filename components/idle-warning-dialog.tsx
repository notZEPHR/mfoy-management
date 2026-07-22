'use client'

import { ArrowRight, Lock } from "lucide-react"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle, DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const RADIUS = 45
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
/** Below this share of the countdown the gauge switches to the destructive colour. */
const URGENT_BELOW = 0.25

const pad = (value: number) => String(value).padStart(2, "0")

/** 220 -> "03:40" */
const formatClock = (totalSeconds: number) => {
    const safe = Math.max(totalSeconds, 0)
    return `${pad(Math.floor(safe / 60))}:${pad(safe % 60)}`
}

/** 220 -> "3 minutes, 40 seconds" */
const formatSpoken = (totalSeconds: number) => {
    const safe = Math.max(totalSeconds, 0)
    const minutes = Math.floor(safe / 60)
    const seconds = safe % 60
    const parts: string[] = []

    if (minutes > 0) parts.push(`${minutes} minute${minutes === 1 ? "" : "s"}`)
    // Keep a seconds clause when the countdown is under a minute, so the
    // sentence never reads "logged out in" with nothing after it.
    if (seconds > 0 || minutes === 0) parts.push(`${seconds} second${seconds === 1 ? "" : "s"}`)

    return parts.join(", ")
}

interface IdleWarningDialogProps {
    open: boolean
    secondsLeft: number
    /** Full length of the countdown, so the gauge knows what fraction is left. */
    totalSeconds: number
    onStayActive: () => void
    onSignOut: () => void
}

const IdleWarningDialog = ({
    open,
    secondsLeft,
    totalSeconds,
    onStayActive,
    onSignOut,
}: IdleWarningDialogProps) => {
    const remaining = totalSeconds > 0 ? Math.min(Math.max(secondsLeft / totalSeconds, 0), 1) : 0
    const isUrgent = remaining <= URGENT_BELOW

    // Neither Escape nor a backdrop click may dismiss this: silently sending the
    // countdown back behind the page would sign the user out with no warning left
    // on screen. Cancelling the request stops Base UI's own close handling too,
    // rather than relying on the controlled `open` prop to quietly override it.
    return (
        <Dialog
            open={open}
            disablePointerDismissal
            onOpenChange={(nextOpen, details) => {
                if (!nextOpen) details.cancel()
            }}
        >
            <DialogTrigger className="hidden"></DialogTrigger>
            <DialogContent showCloseButton={false} className="styled-shape gap-0 rounded-lg sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle className="text-left text-base font-semibold text-ring">
                        Session Timeout
                    </DialogTitle>
                    {/* The visible countdown ticks every second, which would flood a screen
                        reader, so the accessible description is static instead. */}
                    <DialogDescription className="sr-only">
                        Your session is about to expire. Choose Continue to stay signed in, or
                        Logout to sign out now.
                    </DialogDescription>
                </DialogHeader>

                <div className="flex flex-col items-center gap-5 py-8 sm:py-10">
                    <div className="relative size-28 sm:size-32">
                        <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
                            <circle
                                cx="50"
                                cy="50"
                                r={RADIUS}
                                fill="none"
                                strokeWidth="8"
                                strokeLinecap="round"
                                strokeDasharray={CIRCUMFERENCE}
                                strokeDashoffset={CIRCUMFERENCE * (1 - remaining)}
                                // The countdown only ticks once a second; the transition is what
                                // makes the arc sweep smoothly between ticks rather than jump.
                                className={cn(
                                    "transition-[stroke-dashoffset,stroke] duration-1000 ease-linear",
                                    isUrgent ? "stroke-destructive" : "stroke-ring"
                                )}
                            />
                        </svg>
                        <div className="absolute inset-0 grid place-items-center">
                            <span
                                className={cn(
                                    "font-mono text-2xl font-bold tabular-nums sm:text-3xl",
                                    isUrgent ? "text-destructive" : "text-ring"
                                )}
                            >
                                {formatClock(secondsLeft)}
                            </span>
                        </div>
                    </div>

                    {/* role=timer with aria-live off is the standard pairing: it carries the
                        semantics without announcing every tick. */}
                    <p
                        role="timer"
                        aria-live="off"
                        className="text-balance px-2 text-center text-sm text-muted-foreground"
                    >
                        You will be logged out in{" "}
                        <span className="font-semibold text-foreground">{formatSpoken(secondsLeft)}</span>
                    </p>
                </div>

                <DialogFooter className="gap-3 sm:items-center sm:justify-between">
                    <Button
                        variant="ghost"
                        onClick={onSignOut}
                        className="styled-shape rounded-lg text-destructive hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                    >
                        <Lock size={16} />
                        Logout
                    </Button>
                    <Button
                        variant="outline"
                        onClick={onStayActive}
                        className="styled-shape rounded-lg border-ring text-ring hover:bg-ring hover:text-white cursor-pointer"
                    >
                        Continue
                        <ArrowRight size={16} />
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export default IdleWarningDialog
