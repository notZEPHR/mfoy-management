'use client'

import { useState } from "react";
import {CheckCircle, Layers, Lock} from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import {FieldGroup, FieldSet, Field, FieldError} from "@/components/ui/field";
import {Controller, useForm} from "react-hook-form";
import {Input} from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {ForgotPasswordSchema} from "@/lib/form-schemas";
import {zodResolver} from "@hookform/resolvers/zod";
import z from "zod";

type ForgotPasswordValues = z.input<typeof ForgotPasswordSchema>;

const ForgotPasswordForm = () => {
    const [sent, setSent] = useState(false);

    const {control, handleSubmit, formState} = useForm<ForgotPasswordValues>({
        resolver: zodResolver(ForgotPasswordSchema),
        mode: "onTouched",
        defaultValues: {email: ""}
    })

    const {isSubmitting} = formState;

    const onSubmit = async () => {
        setSent(true)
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
                        <div className="text-center">
                            <div className="w-14 h-14 bg-emerald-500/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                                <CheckCircle size={26} className="text-emerald-500" />
                            </div>
                            <h2 className="text-lg font-bold text-foreground mb-2">Check your inbox</h2>
                            <p className="text-sm text-muted-foreground mb-6">We&#39;ve sent a password reset link to your email address.</p>
                            <Link href="/sign-in" className="text-sm text-[#C4A84C] hover:text-[#8B7235] font-semibold transition-colors">← Back to sign in</Link>
                        </div>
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
                                        onClick={onSubmit}
                                        disabled={isSubmitting}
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
