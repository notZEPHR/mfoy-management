'use client'

import { CheckCircle } from "lucide-react"
import { useEffect, useRef, useState } from "react";
import {Button} from "@/components/ui/button";
import { toast } from "sonner";
import {useAuth} from "@/lib/context/auth-context";
import {cn} from "@/lib/utils";

interface EmailResendProps {
    type: "sign-up" | "forgot-password";
    text: string;
    email: string;
    organizationName?: string;
    organizationType?: string;
}

const EmailResend = ({ type, text, email, organizationName, organizationType }: EmailResendProps) => {
    const {sendVerificationEmail, requestPasswordReset} = useAuth()
    const [timeToNextResend, setTimeToNextResend] = useState(30);
    const interval = useRef<ReturnType<typeof setInterval> | null>(null);

    const startOtpResendCountdown = (time = 30) => {

        setTimeToNextResend(time);

        if (interval.current) clearInterval(interval.current);
        interval.current = setInterval(() => {
            setTimeToNextResend((t) => {
                const newT = t - 1;

                if (newT <= 0) {
                    if (interval.current) clearInterval(interval.current);
                    return 0;
                }
                return newT;
            });
        }, 1000);
    };

    useEffect(() => {
        const id = setTimeout(() => startOtpResendCountdown(), 0);
        return () => {
            clearTimeout(id);
            if (interval.current) clearInterval(interval.current);
        };
    }, []);

    const handleResend = async () => {
        if (type === "sign-up") {
            if (!organizationName || !organizationType) {
                toast.error("Missing organization details. Please sign up again.")
                return
            }
            await sendVerificationEmail({
                email,
                callbackURL: `/onboarding?name=${encodeURIComponent(organizationName)}&type=${encodeURIComponent(organizationType)}`
            }, {
                onError: (error) => {
                    toast.error(error.error.message || 'Failed to send Email')
                },
                onSuccess: () => {
                    startOtpResendCountdown(30)
                    toast.success("Email sent!")
                }
            })
        }
        if (type === "forgot-password") {
            await requestPasswordReset({
                email,
                redirectTo: "/password-reset"
            }, {
                onError: (error) => {
                    toast.error(error.error.message || 'Failed to send Email')
                },
                onSuccess: () => {
                    startOtpResendCountdown(30)
                    toast.success("Email sent!")
                }
            }
            )
        }
    }
    return (
        <div className="min-h-screen flex justify-center items-center gap-5">
            <div className="bg-card border border-border styled-shape rounded-lg p-8 shadow-xl text-center">
                <div className="w-14 h-14 bg-emerald-500/10 styled-shape rounded-lg flex items-center justify-center mx-auto mb-4">
                    <CheckCircle size={26} className="text-emerald-500" />
                </div>
                <h2 className="text-lg font-bold text-foreground mb-2">Check your inbox</h2>
                <p className="text-sm text-muted-foreground mb-6"><span>{text}</span></p>
                <div className="text-sm text-muted-foreground mb-6">
                    Didn&#39;t receive the email?{" "}
                    <Button
                        type="button"
                        className={cn(
                            "bg-transparent hover:bg-transparent border-none shadow-none p-0 h-auto font-normal text-sm",
                            timeToNextResend > 0
                                ? "cursor-not-allowed text-muted-foreground"
                                : "underline cursor-pointer text-[#214079] hover:text-[#1A3260]"
                        )}
                        disabled={timeToNextResend > 0}
                        onClick={handleResend}
                    >
                        {timeToNextResend > 0 ? `Resend in ${timeToNextResend}` : "Resend"}
                    </Button>
                </div>

            </div>
        </div>
    )
}
export default EmailResend