'use client'

import { useState } from "react";
import {Layers, Lock} from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import {FieldGroup, FieldSet, Field, FieldError, FieldLabel} from "@/components/ui/field";
import {Controller, useForm} from "react-hook-form";
import {Input} from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {ForgotPasswordSchema} from "@/lib/form-schemas";
import {zodResolver} from "@hookform/resolvers/zod";
import z from "zod";
import {useAuth} from "@/lib/context/auth-context";
import { toast } from "sonner";
import EmailResend from "@/app/(auth)/_components/email-resend";

type ForgotPasswordValues = z.input<typeof ForgotPasswordSchema>;

const ForgotPasswordForm = () => {
    const [sent, setSent] = useState(false);
    const {requestPasswordReset} = useAuth()

    const {control, handleSubmit, formState, getValues} = useForm<ForgotPasswordValues>({
        resolver: zodResolver(ForgotPasswordSchema),
        mode: "onTouched",
        defaultValues: {email: ""}
    })

    const {isSubmitting, isValid} = formState;

    const onSubmit = async (value: ForgotPasswordValues) => {
        await requestPasswordReset({
            email: value.email,
            redirectTo: "/password-reset"
        }, {
            onError: (error) => {
                toast.error(error.error.message || "Error sending password reset email")
                console.error("Error sending password reset email:", error)
            },
            onSuccess: () => {
                setSent(true)
            }
        })
    }
    return (
        <div className="min-h-screen flex items-center justify-center bg-background px-4">
            <div className="w-full max-w-95">
                <div className="flex items-center gap-2.5 mb-10 justify-center">
                    <div className="w-9 h-9 rounded-xl bg-[#C4A84C] flex items-center justify-center">
                        <Layers size={17} className="text-[#1A1815]" />
                    </div>
                    <span className="font-semibold text-foreground text-lg tracking-tight">Nexus Suite</span>
                </div>
                <div className="bg-card border border-border rounded-2xl p-8 shadow-xl">
                    {sent ? (
                        <EmailResend
                            type="forgot-password"
                            text="We&#39;ve sent a password reset link to your email address."
                            email={getValues("email")}
                        />
                    ) : (
                        <form onSubmit={handleSubmit(onSubmit)}>
                            <div className="flex flex-row gap-3">
                                <div className="w-11 h-11 bg-[#C4A84C]/12 rounded-xl flex items-center justify-center mb-5">
                                    <Lock size={18} className="text-[#C4A84C]" />
                                </div>
                                <div className="leading-2">
                                    <h1 className="text-xl font-bold text-foreground mb-1">Forgot password</h1>
                                    <p className="text-xs text-muted-foreground mb-6">Enter your email and we&#39;ll send a reset link.</p>
                                </div>
                            </div>
                            <div className="mt-5 space-y-4">
                                <FieldGroup>
                                    <FieldSet>
                                        <Controller
                                            name="email"
                                            control={control}
                                            render={({ field, fieldState }) => (
                                                <Field data-invalid={fieldState.invalid}>
                                                    <FieldLabel
                                                        htmlFor="email"
                                                        className="text-xs font-semibold text-foreground uppercase tracking-wider"
                                                    >
                                                        Email
                                                    </FieldLabel>
                                                    <Input
                                                        {...field}
                                                        type="email"
                                                        id="email"
                                                        className="w-full p-5 rounded-xl border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                                        placeholder="johndoe@gmail.com"
                                                        autoComplete="email webauthn"
                                                        disabled={isSubmitting}
                                                        aria-label="email address"
                                                        aria-invalid={fieldState.invalid}
                                                        aria-describedby={
                                                            fieldState.invalid ? "email-error" : undefined
                                                        }
                                                    />
                                                    {fieldState.invalid && (
                                                        <FieldError
                                                            id="email-error"
                                                            errors={[fieldState.error]}
                                                        />
                                                    )}
                                                </Field>
                                            )}
                                        />
                                    </FieldSet>
                                </FieldGroup>
                                <Field>
                                    <Button
                                        type="submit"
                                        disabled={isSubmitting || !isValid}
                                        className="w-full py-3 bg-[#C4A84C] hover:bg-[#B89840] text-[#1A1815] font-bold rounded-xl text-sm transition-colors cursor-pointer"
                                    >
                                        {isSubmitting ? (
                                            <Spinner className="h-5 w-5"/>
                                        ) : "Send reset link"}
                                    </Button>
                                </Field>
                            </div>
                            <div className="mt-5 text-center">
                                <Link href="/sign-in" className="text-sm text-muted-foreground hover:text-foreground transition-colors">← Back to sign in</Link>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </div>
    )
}
export default ForgotPasswordForm
