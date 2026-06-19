'use client'

import { AlertCircle } from "lucide-react"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"

interface IdleWarningDialogProps {
    open: boolean
    secondsLeft: number
    onStayActive: () => void
    onSignOut: () => void
}

const IdleWarningDialog = ({ open, secondsLeft, onStayActive, onSignOut }: IdleWarningDialogProps) => {
    return (
        <Dialog open={open} onOpenChange={() => { /* lock — must choose an action */ }}>
            <DialogTrigger className="hidden" />
            <DialogContent className="styled-shape rounded-lg">
                <DialogHeader className="flex flex-row gap-3 pt-3">
                    <div className="w-10 h-10 bg-amber-500/15 styled-shape rounded-lg flex items-center justify-center shrink-0">
                        <AlertCircle size={18} className="text-amber-600" />
                    </div>
                    <div className="leading-2">
                        <DialogTitle>Still there?</DialogTitle>
                        <DialogDescription>
                            You&apos;ll be signed out due to inactivity.
                        </DialogDescription>
                    </div>
                </DialogHeader>

                <div className="text-center py-4">
                    <p className="text-4xl font-bold text-amber-600 font-mono tabular-nums">
                        {secondsLeft}s
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                        Signing out automatically
                    </p>
                </div>

                <div className="flex gap-3">
                    <Button
                        onClick={onSignOut}
                        className="flex-1 bg-card border border-border text-foreground hover:bg-muted styled-shape rounded-lg cursor-pointer"
                    >
                        Sign out
                    </Button>
                    <Button
                        onClick={onStayActive}
                        className="flex-1 bg-[#214079] hover:bg-[#1A3260] text-white styled-shape rounded-lg cursor-pointer"
                    >
                        Stay signed in
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    )
}

export default IdleWarningDialog