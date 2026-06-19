'use client'

import QRCode from "react-qr-code"
import {Field, FieldError, FieldGroup, FieldLabel, FieldSet} from "@/components/ui/field";
import { Controller, useForm } from "react-hook-form";
import {Input} from "@/components/ui/input";
import {Button} from "@/components/ui/button";
import {Spinner} from "@/components/ui/spinner";
import {Check, Copy} from "lucide-react";
import {QrSchema} from "@/lib/form-schemas";
import { zodResolver } from "@hookform/resolvers/zod";
import {useMutation} from "@tanstack/react-query";
import { toast } from "sonner";
import {useAuth} from "@/lib/context/auth-context";
import z from "zod";
import { useState } from "react";

interface QrCodeVerifyProps {
    totpURI: string;
    backupCodes: string[];
}

type TwoFactorEnableValues = z.input<typeof QrSchema>

const QrCodeVerify = ({ totpURI, backupCodes }: QrCodeVerifyProps) => {
    const { session, verifyTwoFactor } = useAuth()
    const [copied, setCopied] = useState(false)
    const is2FAEnabled = session?.user.twoFactorEnabled ?? false

    const { control, handleSubmit } = useForm<TwoFactorEnableValues>({
        resolver: zodResolver(QrSchema),
        defaultValues: {code: ""}
    })

    const {mutate, isPending} = useMutation({
        mutationKey: ["verify-totp"],
        mutationFn: (code: TwoFactorEnableValues) => verifyTwoFactor(code),
        onSuccess: async () => {toast.success("2FA Enabled!")},
        onError: async (error) => {toast.error(error.message || "Failed verify code. Please try again.")}
    })

    const onSubmit = (values: TwoFactorEnableValues) => {
        mutate({code: values.code})
    }

    const handleCopy = async () => {
        await navigator.clipboard.writeText(backupCodes.join("\n"))
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
    }

    if (is2FAEnabled) {
        return (
            <div className="bg-muted/30 border border-border styled-shape rounded-lg p-4">
                <p className="text-xs font-semibold text-foreground mb-2">Recovery Codes</p>
                <p className="text-xs text-muted-foreground mb-3">
                    Save these codes in a safe place. You can use them to access your account if you lose your device.
                </p>
                <div className="grid grid-cols-2 gap-2 mb-3">
                    {backupCodes.map((code) => (
                        <div key={code} className="bg-background border border-border styled-shape rounded-lg px-3 py-2 text-xs font-mono text-foreground text-center tracking-wider">
                            {code}
                        </div>
                    ))}
                </div>
                <Button
                    type="button"
                    variant="outline"
                    onClick={handleCopy}
                    className="styled-shape rounded-lg w-full gap-2 text-xs cursor-pointer transition-all active:scale-95 active:translate-y-0.5 active:shadow-sm"
                >
                    {copied ? (
                        <>
                            <Check size={12} className="text-emerald-500" />
                            Copied!
                        </>
                    ) : (
                        <>
                            <Copy size={12} />
                            Copy all codes
                        </>
                    )}
                </Button>
            </div>
        )
    }

    return (
        <>
            <div className="flex items-center justify-center mb-4">
                <div className="p-4 bg-white w-fit styled-shape rounded-lg border border-border">
                    <QRCode size={256} value={totpURI}/>
                </div>
            </div>
            <form onSubmit={handleSubmit(onSubmit)}>
                <FieldGroup>
                    <FieldSet>
                        <Controller
                            name="code"
                            control={control}
                            render={({field, fieldState}) => (
                                <Field>
                                    <FieldLabel>Code</FieldLabel>
                                    <Input
                                        noRing
                                        {...field}
                                        type="code"
                                        id="code"
                                        className="w-full p-5 styled-shape rounded-lg border border-border bg-card text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                        placeholder="e.g. 123456"
                                        disabled={isPending}
                                        aria-invalid={fieldState.invalid}
                                        aria-label="2fa-code"
                                        aria-describedby={
                                            fieldState.invalid ? "code-error" : undefined
                                        }
                                    />
                                    {fieldState.invalid && (
                                        <FieldError
                                            id="code-error"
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
                        disabled={isPending}
                        className="styled-shape rounded-lg w-full py-5 mt-6 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] font-bold text-sm transition-colors shadow-md shadow-[#214079]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-95 active:translate-y-0.5 active:shadow-sm"
                    >
                        {isPending ? <Spinner className="h-5 w-5"/> : "Enable 2FA"}
                    </Button>
                </Field>
            </form>
        </>
    )
}
export default QrCodeVerify
