'use client'

import {CheckCircle, Eye, EyeOff, LockOpen} from "lucide-react";
import { Button } from "@/components/ui/button";
import {FieldGroup, FieldSet, Field, FieldError, FieldLabel} from "@/components/ui/field";
import {Controller, useForm, useWatch} from "react-hook-form";
import {Input} from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {PasswordResetSchema} from "@/lib/form-schemas";
import {zodResolver} from "@hookform/resolvers/zod";
import z from "zod";
import Rule from "@/app/(auth)/_components/rule";
import {useState} from "react";
import {getPasswordStrength} from "@/lib/utils";
import {useAuth} from "@/lib/context/auth-context";
import Link from "next/link";
import { toast } from "sonner";
import {useNetwork} from "@/components/providers/network-provider";
type PasswordResetValues = z.input<typeof PasswordResetSchema>;

const PasswordResetForm = ({ token }: { token: string }) => {
    const [showPassword, setShowPassword] = useState(false)
    const [showConfirmPassword, setShowConfirmPassword] = useState(false)
    const [success, setSuccess] = useState(false)
    const {resetPassword} = useAuth()
    const {isOnline} = useNetwork()

    const {control, handleSubmit, formState} = useForm<PasswordResetValues>({
        resolver: zodResolver(PasswordResetSchema),
        defaultValues: {
            password: "",
            confirmPassword: ""
        }
    })

    const {isSubmitting} = formState;
    const password = useWatch({control, name: "password"})
    const confirmPassword = useWatch({ control, name: "confirmPassword" })
    const rules = getPasswordStrength(password)
    const rulesMet = rules.length && rules.hasSpecial && rules.hasNumber && rules.hasUpper && password === confirmPassword && confirmPassword.length

    const onSubmit = async (value: PasswordResetValues) => {
        await resetPassword({
            newPassword: value.password,
            token
        }, {
            onError: (error) => {
                toast.error(error.error.message || "Error resetting password")
                console.error("Error resetting password:", error)
            },
            onSuccess: () => {
                setSuccess(true)
            }
        })
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-background px-4">
            <div className="w-full max-w-95">
                <div className="bg-card border border-border styled-shape styled-shape rounded-lg p-8 shadow-xl">
                    {success ? (
                        <div className="text-center">
                            <div className="w-14 h-14 bg-emerald-500/10 styled-shape styled-shape rounded-lg flex items-center justify-center mx-auto mb-4">
                                <CheckCircle size={26} className="text-emerald-500" />
                            </div>
                            <h2 className="text-lg font-bold text-foreground mb-2">Password reset successful</h2>
                            <p className="text-sm text-muted-foreground mb-6">Your password has been updated. You can now sign in with your new password.</p>
                            <Link href="/sign-in" className="text-sm text-[#214079] hover:text-[#3D5A8B] font-semibold transition-colors">← Back to sign in</Link>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit(onSubmit)}>
                            <div className="flex flex-row gap-3">
                                <div className="w-11 h-11 bg-[#214079]/12 styled-shape rounded-lg flex items-center justify-center mb-5">
                                    <LockOpen size={18} className="text-[#214079]" />
                                </div>
                                <div className="leading-2">
                                    <h1 className="text-xl font-bold text-foreground mb-1">Reset password</h1>
                                    <p className="text-sm text-muted-foreground mb-6">Enter your new password.</p>
                                </div>
                            </div>
                            <div className="mt-5 space-y-4">
                                <FieldGroup>
                                    <FieldSet>
                                        <Controller
                                            name="password"
                                            control={control}
                                            render={({field, fieldState}) => (
                                                <Field data-invalid={fieldState.invalid}>
                                                    <FieldLabel
                                                        htmlFor="password"
                                                        className="text-xs font-semibold text-foreground uppercase tracking-wider"
                                                    >
                                                        New Password
                                                    </FieldLabel>
                                                    <div className="relative">
                                                        <Input
                                                            noRing
                                                            {...field}
                                                            type={showPassword ? "text" : "password"}
                                                            id="new-password"
                                                            className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                            placeholder="••••••••"
                                                            disabled={isSubmitting}
                                                            aria-label="new password"
                                                            aria-invalid={fieldState.invalid}
                                                            aria-describedby={
                                                                fieldState.invalid
                                                                    ? "new-password-error"
                                                                    : undefined
                                                            }
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={() => setShowPassword((v) => !v)}
                                                            className="absolute inset-y-0 z-1 right-3 flex items-center text-muted-foreground hover:text-primary cursor-pointer"
                                                            aria-label={showPassword ? "Hide password" : "Show password"}
                                                            title={showPassword ? "Hide password" : "Show password"}
                                                        >
                                                            {showPassword ? (
                                                                <EyeOff className="h-4 w-4"/>
                                                            ) : (
                                                                <Eye className="h-4 w-4"/>
                                                            )}
                                                        </button>
                                                    </div>
                                                    {fieldState.invalid && (
                                                        <FieldError
                                                            id="password-error"
                                                            errors={[fieldState.error]}
                                                        />
                                                    )}
                                                    {password.length > 0 && (
                                                        <div className="flex gap-2">
                                                            <div className="flex flex-col gap-2">
                                                                <Rule met={rules?.length} label="At least 8 characters" />
                                                                <Rule met={rules?.hasUpper} label="One uppercase letter" />
                                                            </div>
                                                            <div className="flex flex-col gap-2">
                                                                <Rule met={rules?.hasNumber} label="One number" />
                                                                <Rule met={rules?.hasSpecial} label="One special character" />
                                                            </div>
                                                        </div>
                                                    )}
                                                </Field>
                                            )}
                                        />
                                        <Controller
                                            name="confirmPassword"
                                            control={control}
                                            render={({field, fieldState}) => (
                                                <Field data-invalid={fieldState.invalid}>
                                                    <FieldLabel
                                                        htmlFor="confirm-password"
                                                        className="text-xs font-semibold text-foreground uppercase tracking-wider"
                                                    >
                                                        Confirm Password
                                                    </FieldLabel>
                                                    <div className="relative">
                                                        <Input
                                                            noRing
                                                            {...field}
                                                            type={showConfirmPassword ? "text" : "password"}
                                                            id="confirm-password"
                                                            className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                            placeholder="••••••••"
                                                            disabled={isSubmitting}
                                                            aria-label="confirm-password"
                                                            aria-invalid={fieldState.invalid}
                                                            aria-describedby={
                                                                fieldState.invalid
                                                                    ? "confirm-password-error"
                                                                    : undefined
                                                            }
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={() => setShowConfirmPassword((v) => !v)}
                                                            className="absolute inset-y-0 z-1 right-3 flex items-center text-muted-foreground hover:text-primary cursor-pointer"
                                                            aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                                                            title={showConfirmPassword ? "Hide password" : "Show password"}
                                                        >
                                                            {showConfirmPassword ? (
                                                                <EyeOff className="h-4 w-4"/>
                                                            ) : (
                                                                <Eye className="h-4 w-4"/>
                                                            )}
                                                        </button>
                                                    </div>
                                                    {fieldState.invalid && (
                                                        <FieldError
                                                            id="confirm-password-error"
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
                                        disabled={isSubmitting || !rulesMet || !isOnline}
                                        className="styled-shape w-full py-5 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] font-bold styled-shape rounded-lg text-sm transition-colors cursor-pointer"
                                    >
                                        {isSubmitting ? (
                                            <Spinner className="h-5 w-5"/>
                                        ) : "Reset password"}
                                    </Button>
                                    {!isOnline && (
                                        <p className="text-xs text-yellow-600 font-medium">
                                            You must be online to perform this action
                                        </p>
                                    )}
                                </Field>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </div>
    )
}
export default PasswordResetForm
