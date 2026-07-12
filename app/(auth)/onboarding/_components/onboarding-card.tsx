'use client'

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Image from "next/image";
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import {useAuth} from "@/lib/context/auth-context";
import {authClient} from "@/lib/auth/auth-client";

interface OnboardingCardProps {
    organizationName: string
    organizationType: string
}

type Step = 1 | 2 | 3 | 4
type StepStatus = "complete" | "active" | "pending" | "error"

const steps = [
    { id: 1, label: "Account created" },
    { id: 2, label: "Creating organization" },
    { id: 3, label: "Finalizing workspace" },
]

const RING_CIRCUMFERENCE = 226

const OnboardingCard = ({ organizationName, organizationType }: OnboardingCardProps) => {
    const {push} = useRouter()
    const { organizationCreate, checkSlug } = useAuth()
    const [currentStep, setCurrentStep] = useState<Step>(1)
    const [hasError, setHasError] = useState(false)

    const ringOffset = currentStep === 1
        ? RING_CIRCUMFERENCE * 0.66
        : currentStep === 2
            ? RING_CIRCUMFERENCE * 0.33
            : 0

    const stepLabel = currentStep === 1
        ? "Account created successfully..."
        : currentStep === 2
            ? "Creating your organization..."
            : "Finalizing your workspace..."

    const getStepStatus = (stepId: number): StepStatus => {
        if (hasError && stepId === currentStep) return "error"
        if (stepId < currentStep) return "complete"
        if (stepId === currentStep && currentStep <= 3) return "active"
        return "pending"
    }

    useEffect(() => {
        const setup = async () => {
            // Brief pause so user sees step 1 complete
            await new Promise(r => setTimeout(r, 800))
            setCurrentStep(2)

            const baseSlug = organizationName
                .toLowerCase()
                .trim()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-+|-+$/g, "")

            const { data } = await checkSlug({ slug: baseSlug })

            if (data !== null) {
                const slug = data?.status ? baseSlug : `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`
                await organizationCreate({
                    name: organizationName,
                    type: organizationType,
                    slug,
                }, {
                    onError: (error) => {
                        setHasError(true)
                        toast.error(error.error.message || "Failed to create organization")
                    },
                    onSuccess: async (org) => {
                        setCurrentStep(3)
                        await new Promise(r => setTimeout(r, 1500))
                        setCurrentStep(4)
                        await new Promise(r => setTimeout(r, 600))
                        await authClient.organization.setActive({
                            organizationId: org.data.id
                        }, {
                            onError: (error) => {
                                setHasError(true)
                                toast.error(error.error.message || "Failed to set active organization")
                            },
                            onSuccess: () => {
                                push("/")
                                toast.success("Organization created successfully!")
                            }
                        })
                    }
                })
            } else {
                setHasError(true)
                toast.error("Failed to set up organization. Please try again later.")
            }
        }

        setup()
    }, [])

    return (
        <div className="min-h-screen bg-background flex items-center justify-center px-4">
            <div className="bg-card border border-border styled-shape rounded-lg p-8 shadow-xl w-full max-w-xl">
                <div className="text-center w-full">
                    <div className="relative w-20 h-20 mx-auto mb-8">
                        <svg width="80" height="80" viewBox="0 0 80 80" className="absolute inset-0">
                            <circle
                                cx="40" cy="40" r="36"
                                fill="none"
                                stroke="hsl(var(--border))"
                                strokeWidth="4"
                            />
                            <circle
                                cx="40" cy="40" r="36"
                                fill="none"
                                stroke="#214079"
                                strokeWidth="4"
                                strokeDasharray={RING_CIRCUMFERENCE}
                                strokeDashoffset={ringOffset}
                                strokeLinecap="round"
                                transform="rotate(-90 40 40)"
                                className="transition-all duration-700 ease-in-out"
                            />
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center">
                            <div className="w-12 h-12 rounded-full bg-[#214079]/10 flex items-center justify-center">
                                <Image
                                    src="/logo.png"
                                    alt="Archispace Logo"
                                    className="object-cover inset-0 w-12 h-12"
                                    width={1000}
                                    height={1200}
                                />
                            </div>
                        </div>
                    </div>

                    <h1 className="text-xl font-bold text-foreground mb-2">Setting up your account</h1>
                    <p className="text-sm text-muted-foreground mb-8 transition-all duration-300">{stepLabel}</p>

                    <div className="flex flex-col gap-3">
                        {steps.map((step) => {
                            const status = getStepStatus(step.id)
                            return (
                                <div
                                    key={step.id}
                                    className={cn(
                                        "flex items-center gap-3 px-4 py-3 styled-shape rounded-lg border transition-all duration-300",
                                        status === "pending" && "border-border opacity-40",
                                        status === "active" && "border-[#214079]/30 bg-[#214079]/5",
                                        status === "complete" && "border-emerald-500/20 bg-emerald-500/5",
                                        status === "error" && "border-destructive/20 bg-destructive/5",
                                    )}
                                >
                                    <div className={cn(
                                        "w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-all duration-300",
                                        status === "pending" && "border-2 border-border",
                                        status === "active" && "border-2 border-[#214079]",
                                        status === "complete" && "bg-emerald-500",
                                        status === "error" && "bg-destructive",
                                    )}>
                                        {status === "complete" && (
                                            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                                                <path d="M2 6l3 3 5-5" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                            </svg>
                                        )}
                                        {status === "active" && (
                                            <div className="w-2 h-2 rounded-full bg-[#214079] animate-pulse" />
                                        )}
                                        {status === "error" && (
                                            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                                                <path d="M3 3l6 6M9 3l-6 6" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
                                            </svg>
                                        )}
                                    </div>
                                    <span className={cn(
                                        "text-sm",
                                        status === "pending" && "text-muted-foreground",
                                        status === "active" && "text-foreground font-medium",
                                        status === "complete" && "text-foreground",
                                        status === "error" && "text-destructive",
                                    )}>
                                    {step.label}
                                </span>
                                </div>
                            )
                        })}
                    </div>

                    {hasError && (
                        <p className="text-xs text-muted-foreground mt-6">
                            Something went wrong.{" "}
                            <button
                                onClick={() => push("/sign-in")}
                                className="text-[#214079] hover:text-[#1A3260] font-semibold transition-colors cursor-pointer"
                            >
                                Go back to sign in
                            </button>
                        </p>
                    )}
                </div>
            </div>
        </div>
    )
}

export default OnboardingCard