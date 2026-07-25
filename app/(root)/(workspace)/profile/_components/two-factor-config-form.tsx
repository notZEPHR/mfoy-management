'use client'

import {useState} from "react"
import {Controller, useForm, useWatch} from "react-hook-form";
import z from "zod";
import {TwoFactorSchema} from "@/lib/form-schemas";
import {zodResolver} from "@hookform/resolvers/zod";
import {Field, FieldError, FieldGroup, FieldLabel, FieldSet} from "@/components/ui/field";
import {Input} from "@/components/ui/input";
import {Button} from "@/components/ui/button";
import {Spinner} from "@/components/ui/spinner";
import {EyeOff, Eye} from 'lucide-react'
import {useAuth} from "@/lib/context/auth-context";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import QrCodeVerify from "@/app/(root)/(workspace)/profile/_components/qr-code-verify";

type TwoFactorConfigValues = z.input<typeof TwoFactorSchema>
type TwoFactorData = {
    totpURI: string;
    backupCodes: string[]
}

const TwoFactorConfigForm = ({ isEnabled }: { isEnabled: boolean }) => {
    const {enableTwoFactor, disableTwoFactor} = useAuth()
    const [showPassword, setShowPassword] = useState(false)
    const [twoFactorData, setTwoFactorData] = useState<TwoFactorData | null>(null)

    const { control, handleSubmit, reset } = useForm<TwoFactorConfigValues>({
        resolver: zodResolver(TwoFactorSchema),
        defaultValues: {password: ""}
    })

    const password = useWatch({ control, name: "password" });
    const isEmpty = !!password

    const {mutate: enable2FA, isPending: enabling2FA} = useMutation({
        mutationKey: ["enable-2FA"],
        mutationFn: async (password: TwoFactorConfigValues) => {
            const result = await enableTwoFactor(password)
            if (result.error) {
                throw new Error(result.error.message || "Failed to enable 2FA")
            }
            return result
        },
        onMutate: () => {
            const toastId = toast.loading("Enabling 2FA...")
            return { toastId }
        },
        onSuccess: (data, _values, context) => {
            toast.dismiss(context?.toastId)
            setTwoFactorData(data.data)
            reset()
        },
        onError: (_error, _values, context) => {
            toast.dismiss(context?.toastId)
        }
    })

    const {mutate: disable2FA, isPending: disabling2FA} = useMutation({
        mutationKey: ["disable-2FA"],
        mutationFn: (password: TwoFactorConfigValues) => disableTwoFactor(password),
        onMutate: () => {
            const toastId = toast.loading("Disabling 2FA...")
            return { toastId }
        },
        onSuccess: (_data, _values, context) => {
            toast.dismiss(context?.toastId)
            toast.success("2FA Disabled!")
            reset()
        },
        onError: (_error, _values, context) => {
            toast.dismiss(context?.toastId)
        }
    })

    const handleEnable2FA = (values: TwoFactorConfigValues) => {
       enable2FA({...values})
    }

    const handleDisable2FA = (values: TwoFactorConfigValues) => {
        disable2FA({...values})
    }

    if (twoFactorData !== null) {
        return (<QrCodeVerify{...twoFactorData}/>)
    }

    return (
        <div className="max-h-[70vh] overflow-y-auto px-1 py-1">
            <form onSubmit={handleSubmit(isEnabled ? handleDisable2FA : handleEnable2FA)}>
                <FieldGroup>
                    <FieldSet>
                        <Controller
                            name="password"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel
                                        htmlFor="password"
                                        className="text-xs font-semibold text-foreground uppercase tracking-wider"
                                    >
                                        Password
                                    </FieldLabel>
                                    <div className="relative">
                                        <Input
                                            noRing
                                            {...field}
                                            type={showPassword ? "text" : "password"}
                                            id="password"
                                            className="w-full p-5 styled-shape rounded-lg border border-border bg-card text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                            placeholder="••••••••"
                                            disabled={enabling2FA || disabling2FA}
                                            aria-label="password"
                                            aria-invalid={fieldState.invalid}
                                            aria-describedby={
                                                fieldState.invalid
                                                    ? "password-error"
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
                                </Field>
                            )}
                        />
                    </FieldSet>
                </FieldGroup>
                <Field>
                    <Button
                        type="submit"
                        disabled={enabling2FA || disabling2FA || !isEmpty}
                        className="styled-shape rounded-lg w-full py-5 mt-6 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] font-bold text-sm transition-colors shadow-md shadow-[#214079]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-95 active:translate-y-0.5 active:shadow-sm"
                    >
                        {enabling2FA || disabling2FA
                            ? <Spinner className="h-5 w-5"/>
                            : isEnabled
                                ? "Disable 2FA"
                                : "Enable 2FA"
                        }
                    </Button>
                </Field>
            </form>
        </div>
    )
}
export default TwoFactorConfigForm