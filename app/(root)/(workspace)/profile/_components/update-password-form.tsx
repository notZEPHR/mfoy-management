'use client'

import {useState} from "react"
import {Controller, useForm, useWatch} from "react-hook-form";
import z from "zod";
import {UpdatePasswordSchema} from "@/lib/form-schemas";
import {zodResolver} from "@hookform/resolvers/zod";
import {Field, FieldError, FieldGroup, FieldLabel, FieldSet} from "@/components/ui/field";
import {Input} from "@/components/ui/input";
import {Button} from "@/components/ui/button";
import {Spinner} from "@/components/ui/spinner";
import Rule from "@/app/(auth)/_components/rule";
import {EyeOff, Eye} from 'lucide-react'
import {getPasswordStrength} from "@/lib/utils";
import {useAuth} from "@/lib/context/auth-context";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

type UserPasswordValues = z.input<typeof UpdatePasswordSchema>


const UserUpdateForm = () => {
    const {changePassword} = useAuth()
    const [showCurrentPassword, setShowCurrentPassword] = useState(false)
    const [showNewPassword, setShowNewPassword] = useState(false)
    const [showConfirmPassword, setShowConfirmPassword] = useState(false)

    const { control, handleSubmit, reset } = useForm<UserPasswordValues>({
        resolver: zodResolver(UpdatePasswordSchema),
        defaultValues: {
            currentPassword: "",
            newPassword: "",
            confirmPassword: ""
        }
    })

    const currentPassword = useWatch({ control, name: "currentPassword" })
    const newPassword = useWatch({ control, name: "newPassword" })
    const confirmPassword = useWatch({ control, name: "confirmPassword" })
    const rules = getPasswordStrength(newPassword)

    const rulesMet =
        rules.length &&
        rules.hasSpecial &&
        rules.hasNumber &&
        rules.hasUpper &&
        newPassword === confirmPassword &&
        currentPassword.length &&
        newPassword.length &&
        confirmPassword.length

    const queryClient = useQueryClient()
    const {mutate, isPending} = useMutation({
        mutationKey: ["update-password"],
        mutationFn: ({newPassword, currentPassword}: {newPassword: string, currentPassword: string}) =>
            changePassword({ newPassword, currentPassword, revokeOtherSessions: true }),
        onMutate: () => {
            const toastId = toast.loading("Updating password...")
            return { toastId }
        },
        onSuccess: async (_data, _values, context) => {
            toast.dismiss(context?.toastId)
            toast.success("Password updated successfully.")
            queryClient.invalidateQueries({ queryKey: ["password-last-changed"] })
            reset()
        },
        onError: async (_error, _values, context) => {
            toast.dismiss(context?.toastId)
        }
    })

    const onSubmit = (values: UserPasswordValues) => {
        mutate({ newPassword: values.newPassword, currentPassword: values.currentPassword})
    }

    return (
        <div className="max-h-[70vh] overflow-y-auto px-1 py-1">
            <form onSubmit={handleSubmit(onSubmit)}>
                <FieldGroup>
                    <FieldSet>
                        <Controller
                            name="currentPassword"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel
                                        htmlFor="current-password"
                                        className="text-xs font-semibold text-foreground uppercase tracking-wider"
                                    >
                                        Current Password
                                    </FieldLabel>
                                    <div className="relative">
                                        <Input
                                            noRing
                                            {...field}
                                            type={showCurrentPassword ? "text" : "password"}
                                            id="current-password"
                                            className="w-full p-5 styled-shape rounded-lg border border-border bg-card text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                            placeholder="••••••••"
                                            disabled={isPending}
                                            aria-label="current password"
                                            aria-invalid={fieldState.invalid}
                                            aria-describedby={
                                                fieldState.invalid
                                                    ? "current-password-error"
                                                    : undefined
                                            }
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowCurrentPassword((v) => !v)}
                                            className="absolute inset-y-0 z-1 right-3 flex items-center text-muted-foreground hover:text-primary cursor-pointer"
                                            aria-label={showCurrentPassword ? "Hide password" : "Show password"}
                                            title={showCurrentPassword ? "Hide password" : "Show password"}
                                        >
                                            {showCurrentPassword ? (
                                                <EyeOff className="h-4 w-4"/>
                                            ) : (
                                                <Eye className="h-4 w-4"/>
                                            )}
                                        </button>
                                    </div>
                                    {fieldState.invalid && (
                                        <FieldError
                                            id="current-password-error"
                                            errors={[fieldState.error]}
                                        />
                                    )}
                                </Field>
                            )}
                        />
                        <Controller
                            name="newPassword"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel
                                        htmlFor="new-password"
                                        className="text-xs font-semibold text-foreground uppercase tracking-wider"
                                    >
                                        New Password
                                    </FieldLabel>
                                    <div className="relative">
                                        <Input
                                            noRing
                                            {...field}
                                            type={showNewPassword ? "text" : "password"}
                                            id="new-password"
                                            className="w-full p-5 styled-shape rounded-lg border border-border bg-card text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                            placeholder="••••••••"
                                            disabled={isPending}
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
                                            onClick={() => setShowNewPassword((v) => !v)}
                                            className="absolute inset-y-0 z-1 right-3 flex items-center text-muted-foreground hover:text-primary cursor-pointer"
                                            aria-label={showNewPassword ? "Hide password" : "Show password"}
                                            title={showNewPassword ? "Hide password" : "Show password"}
                                        >
                                            {showNewPassword ? (
                                                <EyeOff className="h-4 w-4"/>
                                            ) : (
                                                <Eye className="h-4 w-4"/>
                                            )}
                                        </button>
                                    </div>
                                    {fieldState.invalid && (
                                        <FieldError
                                            id="new-password-error"
                                            errors={[fieldState.error]}
                                        />
                                    )}
                                    {newPassword.length > 0 && (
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
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel
                                        htmlFor="confirm-password"
                                        className="text-xs font-semibold text-foreground uppercase tracking-wider"
                                    >
                                        Confirm New Password
                                    </FieldLabel>
                                    <div className="relative">
                                        <Input
                                            noRing
                                            {...field}
                                            type={showConfirmPassword ? "text" : "password"}
                                            id="new-password"
                                            className="w-full p-5 styled-shape rounded-lg border border-border bg-card text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                            placeholder="••••••••"
                                            disabled={isPending}
                                            aria-label="confirm password"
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
                <Field>
                    <Button
                        type="submit"
                        disabled={isPending || !rulesMet}
                        className="styled-shape rounded-lg w-full py-5 mt-6 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] font-bold text-sm transition-colors shadow-md shadow-[#214079]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-95 active:translate-y-0.5 active:shadow-sm"
                    >
                        {isPending ? <Spinner className="h-5 w-5"/> : "Update password"}
                    </Button>
                </Field>
            </form>
        </div>
    )
}
export default UserUpdateForm