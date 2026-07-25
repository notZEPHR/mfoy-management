'use client'

import { useState } from "react";
import {Lock} from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import {FieldGroup, FieldSet, Field, FieldError, FieldLabel} from "@/components/ui/field";
import {Controller, useForm, useWatch} from "react-hook-form";
import {Input} from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {ForgotPasswordSchema} from "@/lib/form-schemas";
import {zodResolver} from "@hookform/resolvers/zod";
import z from "zod";
import {useAuth} from "@/lib/context/auth-context";
import { toast } from "sonner";
import EmailResend from "@/app/(auth)/_components/email-resend";
import {useNetwork} from "@/components/providers/network-provider";

type ForgotPasswordValues = z.input<typeof ForgotPasswordSchema>;

const ForgotPasswordForm = () => {
    const [sent, setSent] = useState(false);
    const {requestPasswordReset} = useAuth()
    const {isOnline} = useNetwork()

    const {control, handleSubmit, formState, getValues} = useForm<ForgotPasswordValues>({
        resolver: zodResolver(ForgotPasswordSchema),
        mode: "onBlur",
        defaultValues: {email: ""}
    })

    const { isSubmitting } = formState;
    const isEmpty = !!useWatch({ control, name: 'email' })

    const onSubmit = async (value: ForgotPasswordValues) => {
        await requestPasswordReset({
            email: value.email,
            redirectTo: "/password-reset"
        }, {
            onError: (error) => {
                toast.error(error.error.message || "Error sending password reset email")
            },
            onSuccess: () => {
                setSent(true)
            }
        })
    }
    return (
        <div className="min-h-screen flex items-center justify-center bg-background px-4">
            <div className="w-full max-w-95">
                {sent ? (
                    <EmailResend
                        type="forgot-password"
                        text="We&#39;ve sent a password reset link to your email address."
                        email={getValues("email")}
                    />
                ) : (
                    <div className="bg-card border border-border styled-shape rounded-lg p-8 shadow-xl">
                        <form onSubmit={handleSubmit(onSubmit)}>
                            <div className="flex flex-row gap-3">
                                <div className="w-11 h-11 bg-[#214079]/12 styled-shape rounded-lg flex items-center justify-center mb-5">
                                    <Lock size={18} className="text-[#214079]" />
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
                                                        noRing
                                                        {...field}
                                                        type="email"
                                                        id="email"
                                                        className="shadow-md w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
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
                                <Field className="flex flex-col items-end gap-3 pt-4">
                                    <Button
                                        type="submit"
                                        disabled={isSubmitting || !isEmpty || !isOnline}
                                        className="styled-shape w-full py-5 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] font-bold styled-shape rounded-lg text-sm transition-colors cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm"
                                    >
                                        {isSubmitting ? (
                                            <Spinner className="h-5 w-5"/>
                                        ) : "Send reset link"}
                                    </Button>
                                    {!isOnline && (
                                        <p className="text-xs text-yellow-600 font-medium">
                                            You must be online to perform this action
                                        </p>
                                    )}
                                </Field>
                            </div>
                            <div className="mt-5 text-center">
                                <Link href="/sign-in" className="text-sm text-muted-foreground hover:text-foreground transition-colors">← Back to sign in</Link>
                            </div>
                        </form>
                    </div>
                )}
            </div>
        </div>
    )
}
export default ForgotPasswordForm
