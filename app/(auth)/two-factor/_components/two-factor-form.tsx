'use client'

import { useState, useRef, KeyboardEvent, ClipboardEvent } from "react"
import { useRouter } from "next/navigation"
import { ShieldCheck, KeyRound } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useAuth } from "@/lib/context/auth-context"
import { toast } from "sonner"
import {useNetwork} from "@/components/providers/network-provider";

const TwoFactorForm = () => {
    const {isOnline} = useNetwork()
    const router = useRouter()
    const { verifyTwoFactor, verifyBackupCode } = useAuth()
    const [useBackupCode, setUseBackupCode] = useState(false)
    const [code, setCode] = useState<string[]>(Array(6).fill(""))
    const [backupCode, setBackupCode] = useState("")
    const [isVerifying, setIsVerifying] = useState(false)
    const inputRefs = useRef<(HTMLInputElement | null)[]>([])

    const handleCodeChange = (index: number, value: string) => {
        if (!/^\d*$/.test(value)) return

        const next = [...code]
        next[index] = value
        setCode(next)

        if (value && index < 5) {
            inputRefs.current[index + 1]?.focus()
        }

        if (next.every(d => d) && next.join("").length === 6) {
            handleVerifyTotp(next.join(""))
        }
    }

    const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Backspace" && !code[index] && index > 0) {
            inputRefs.current[index - 1]?.focus()
        }
    }

    const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
        e.preventDefault()
        const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6)
        if (!pasted) return

        const next = Array(6).fill("")
        pasted.split("").forEach((d, i) => { next[i] = d })
        setCode(next)

        if (pasted.length === 6) {
            handleVerifyTotp(pasted)
        } else {
            inputRefs.current[pasted.length]?.focus()
        }
    }

    const handleVerifyTotp = async (fullCode: string) => {
        setIsVerifying(true)
        await verifyTwoFactor({ code: fullCode }, {
            onError: (error) => {
                toast.error(error.error.message || "Invalid code. Please try again.")
                setCode(Array(6).fill(""))
                inputRefs.current[0]?.focus()
            },
            onSuccess: () => {
                toast.success("Signed in successfully")
                router.push("/")
            }
        })
        setIsVerifying(false)
    }

    const handleVerifyBackupCode = async () => {
        if (!backupCode.trim()) return
        setIsVerifying(true)
        await verifyBackupCode({ code: backupCode.trim() }, {
            onError: (error) => {
                toast.error(error.error.message || "Invalid backup code")
            },
            onSuccess: () => {
                toast.success("Signed in successfully")
                router.push("/")
            }
        })
        setIsVerifying(false)
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-background px-4">
            <div className="w-full max-w-95">
                <div className="bg-card border border-border styled-shape rounded-lg p-8 shadow-xl">
                    {!useBackupCode ? (
                        <form className="space-y-6">
                            <div className="flex flex-row gap-3">
                                <div className="w-11 h-11 bg-[#214079]/12 styled-shape rounded-lg flex items-center justify-center mb-5">
                                    <ShieldCheck size={22} className="text-[#214079]" />
                                </div>
                                <div className="leading-2">
                                    <h1 className="text-xl font-bold text-foreground mb-1">Two-factor verification</h1>
                                    <p className="text-xs text-muted-foreground">Enter the 6-digit code from your authenticator app</p>
                                </div>
                            </div>

                            <div className="flex gap-2 justify-center mb-6">
                                {code.map((digit, i) => (
                                    <input
                                        key={i}
                                        ref={(el) => { inputRefs.current[i] = el }}
                                        type="text"
                                        inputMode="numeric"
                                        maxLength={1}
                                        value={digit}
                                        disabled={isVerifying}
                                        onChange={(e) => handleCodeChange(i, e.target.value)}
                                        onKeyDown={(e) => handleKeyDown(i, e)}
                                        onPaste={handlePaste}
                                        className="shadow-md w-11 h-13 text-center text-lg font-semibold styled-shape rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                    />
                                ))}
                            </div>

                            <div className="flex flex-col items-end gap-3 pt-4">
                                <Button
                                    type="button"
                                    disabled={isVerifying || code.some(d => !d) || !isOnline}
                                    onClick={() => handleVerifyTotp(code.join(""))}
                                    className="styled-shape w-full py-5 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] font-bold rounded-lg text-sm transition-colors cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm"
                                >
                                    {isVerifying ? <Spinner className="h-5 w-5" /> : "Verify and sign in"}
                                </Button>
                                {!isOnline && (
                                    <p className="text-xs text-yellow-600 font-medium">
                                        You must be online to perform this action
                                    </p>
                                )}
                            </div>


                            <div className="flex items-center gap-3 mb-5">
                                <div className="flex-1 h-px bg-border" />
                                <span className="text-xs text-muted-foreground">or</span>
                                <div className="flex-1 h-px bg-border" />
                            </div>

                            <Button
                                type="button"
                                variant="outline"
                                disabled={isVerifying || !isOnline}
                                onClick={() => setUseBackupCode(true)}
                                className="w-full py-5 styled-shape rounded-lg text-sm flex items-center justify-center gap-2 cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm"
                            >
                                <KeyRound size={15} />
                                Use a backup code instead
                            </Button>
                        </form>
                    ) : (
                        <form className="space-y-6">
                            <div className="flex flex-row gap-3">
                                <div className="w-10 h-10 bg-[#214079]/12 styled-shape rounded-lg flex items-center justify-center mb-5">
                                    <KeyRound size={18} className="text-[#214079]" />
                                </div>
                                <div className="leading-2">
                                    <h1 className="text-xl font-bold text-foreground mb-1">Enter backup code</h1>
                                    <p className="text-xs text-muted-foreground">Use one of the recovery codes you saved when setting up 2FA</p>
                                </div>
                            </div>

                            <div className="mb-6">
                                <label className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider">
                                    Backup code
                                </label>
                                <input
                                    type="text"
                                    placeholder="xxxxx-xxxxx"
                                    value={backupCode}
                                    disabled={isVerifying}
                                    onChange={(e) => setBackupCode(e.target.value)}
                                    className="shadow-md w-full p-2 text-center font-mono text-xl tracking-widest styled-shape rounded-lg border border-border bg-background text-foreground focus:outline-none transition-all"
                                />
                                <p className="text-xs text-muted-foreground mt-2">Each backup code can only be used once</p>
                            </div>

                            <div className="flex flex-col items-end gap-3 pt-4">
                                <Button
                                    type="button"
                                    disabled={isVerifying || !backupCode.trim() || !isOnline}
                                    onClick={handleVerifyBackupCode}
                                    className="styled-shape w-full py-5 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] font-bold rounded-lg text-sm transition-colors cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm"
                                >
                                    {isVerifying ? <Spinner className="h-5 w-5" /> : "Verify and sign in"}
                                </Button>
                                {!isOnline && (
                                    <p className="text-xs text-yellow-600 font-medium">
                                        You must be online to perform this action
                                    </p>
                                )}
                            </div>

                            <div className="flex items-center gap-3 mb-5">
                                <div className="flex-1 h-px bg-border" />
                                <span className="text-xs text-muted-foreground">or</span>
                                <div className="flex-1 h-px bg-border" />
                            </div>

                            <Button
                                type="button"
                                variant="outline"
                                disabled={isVerifying || !isOnline}
                                onClick={() => setUseBackupCode(false)}
                                className="w-full py-5 styled-shape rounded-lg text-sm flex items-center justify-center gap-2 cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm"
                            >
                                <ShieldCheck size={15} />
                                Use authenticator app instead
                            </Button>
                        </form>
                    )}
                </div>

                <p className="mt-6 text-center text-xs text-muted-foreground">
                    Having trouble? <a href="mailto:support@nexussuite.com" className="text-[#214079] hover:text-[#8B7235] font-semibold transition-colors">Contact support</a>
                </p>
            </div>
        </div>
    )
}
export default TwoFactorForm
