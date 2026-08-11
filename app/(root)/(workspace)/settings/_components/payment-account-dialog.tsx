'use client'

import {useEffect} from "react"
import {Controller, useForm} from "react-hook-form"
import {zodResolver} from "@hookform/resolvers/zod"
import z from "zod"
import {Check} from "lucide-react"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
 DialogTrigger} from "@/components/ui/dialog"
import {Button} from "@/components/ui/button"
import {Input} from "@/components/ui/input"
import {Field, FieldError} from "@/components/ui/field"
import {Spinner} from "@/components/ui/spinner"
import {PaymentAccountSchema} from "@/lib/form-schemas"
import {cn} from "@/lib/utils"

export type PaymentAccountValues = z.infer<typeof PaymentAccountSchema>

const EMPTY: PaymentAccountValues = {type: "bank", label: "", accountName: "", number: "", showByDefault: true}

interface Props {
    open: boolean
    onOpenChange: (open: boolean) => void
    title: string
    defaultValues?: PaymentAccountValues
    onSubmit: (values: PaymentAccountValues) => void
    isPending: boolean
}

const inputClass = "w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"

const PaymentAccountDialog = ({open, onOpenChange, title, defaultValues, onSubmit, isPending}: Props) => {
    const {control, handleSubmit, reset, formState: {isValid}} = useForm<PaymentAccountValues>({
        resolver: zodResolver(PaymentAccountSchema),
        mode: "onChange",
        defaultValues: defaultValues ?? EMPTY,
    })

    useEffect(() => {
        if (open) reset(defaultValues ?? EMPTY)
    }, [open, defaultValues, reset])

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogTrigger className="hidden"/>
            <DialogContent className="styled-shape rounded-lg">
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>A bank account or mobile-money number customers can pay into.</DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <Controller
                        name="type"
                        control={control}
                        render={({field}) => (
                            <div className="grid grid-cols-2 gap-2">
                                {(["bank", "mobile"] as const).map((t) => (
                                    <button
                                        key={t}
                                        type="button"
                                        onClick={() => field.onChange(t)}
                                        className={cn(
                                            "py-3 styled-shape rounded-lg text-sm font-semibold border transition-colors cursor-pointer",
                                            field.value === t
                                                ? "bg-[#214079]/10 border-[#214079] text-[#214079]"
                                                : "bg-background border-border text-muted-foreground hover:border-[#214079]/40",
                                        )}
                                    >
                                        {t === "bank" ? "Bank account" : "Mobile money"}
                                    </button>
                                ))}
                            </div>
                        )}
                    />

                    <Controller
                        name="label"
                        control={control}
                        render={({field, fieldState}) => (
                            <Field data-invalid={fieldState.invalid}>
                                <Input noRing {...field} className={inputClass} placeholder="Provider — e.g. CRDB Bank, M-Pesa" disabled={isPending} aria-label="Provider" />
                                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                            </Field>
                        )}
                    />

                    <Controller
                        name="number"
                        control={control}
                        render={({field, fieldState}) => (
                            <Field data-invalid={fieldState.invalid}>
                                <Input noRing {...field} className={inputClass} placeholder="Account number / phone number" disabled={isPending} aria-label="Account or phone number" />
                                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                            </Field>
                        )}
                    />

                    <Controller
                        name="accountName"
                        control={control}
                        render={({field}) => (
                            <Field>
                                <Input noRing {...field} value={field.value ?? ""} className={inputClass} placeholder="Account name (optional)" disabled={isPending} aria-label="Account name" />
                            </Field>
                        )}
                    />

                    <Controller
                        name="showByDefault"
                        control={control}
                        render={({field}) => (
                            <button
                                type="button"
                                onClick={() => field.onChange(!field.value)}
                                className="flex items-center gap-2.5 cursor-pointer"
                            >
                                <span className={cn(
                                    "w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors",
                                    field.value ? "bg-[#214079] border-[#214079]" : "border-border bg-background",
                                )}>
                                    {field.value && <Check size={11} className="text-white" strokeWidth={3} />}
                                </span>
                                <span className="text-sm text-foreground">Show on new invoices by default</span>
                            </button>
                        )}
                    />

                    <DialogFooter>
                        <Button type="button" variant="outline" disabled={isPending || !isValid} onClick={() => onOpenChange(false)} className="styled-shape rounded-lg cursor-pointer">
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={isPending || !isValid}
                            className="bg-[#214079] hover:bg-[#1A3260] text-white styled-shape rounded-lg cursor-pointer disabled:opacity-50"
                        >
                            {isPending ? <Spinner className="h-4 w-4" /> : "Save account"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}

export default PaymentAccountDialog
