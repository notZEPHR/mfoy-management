'use client'

import {Controller, useForm, useWatch} from "react-hook-form";
import z from "zod";
import {ExpenseSchema} from "@/lib/form-schemas";
import {zodResolver} from "@hookform/resolvers/zod";
import {
    Field,
    FieldError,
    FieldGroup,
    FieldLabel,
    FieldSet
} from "@/components/ui/field";
import {Input} from "@/components/ui/input";
import {Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem} from "@/components/ui/select";
import {Button} from "@/components/ui/button";
import {Spinner} from "@/components/ui/spinner";
import {SUPPLIERS} from "@/constants/utils";
import { Textarea } from "@/components/ui/textarea";

type ExpensesValues = z.input<typeof ExpenseSchema>

interface PurchaseFormProps {
    mode: "add" | "edit"
    defaultValues?: ExpensesValues
}

const ExpenseForm = ({ mode, defaultValues }: PurchaseFormProps) => {
    const { control, formState: {isSubmitting}, handleSubmit } = useForm<ExpensesValues>({
        resolver: zodResolver(ExpenseSchema),
        defaultValues: defaultValues ?? {
            type: "",
            receiver: "",
            amount: 0,
            date: "",
            description: "",
        }
    })

    const type = useWatch({ control, name: "type" })
    const receiver = useWatch({ control, name: "receiver" })
    const amount = useWatch({ control, name: "amount" })
    const date = useWatch({ control, name: "date" })

    const isValid = type && receiver && amount && date && date

    const suppliers = SUPPLIERS.map((item) => ({
        label: item.name,
        value: item.id,
    }))

    const types = [
        { label: "Expense", value: "expense" },
        { label: "Purchase", value: "purchase" },
    ]

    const onSubmit = (values: ExpensesValues) => {
        console.log(values)
    }

    return (
        <div className="max-h-[70vh] overflow-y-auto px-1 py-1">
            <form onSubmit={handleSubmit(onSubmit)}>
                <FieldGroup>
                    <FieldSet>
                        <div className="grid grid-cols-2 gap-4">
                            <Controller
                                name="type"
                                control={control}
                                render={({ field, fieldState }) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel
                                            htmlFor="type"
                                            className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                        >
                                            Expense Type
                                        </FieldLabel>
                                        <Select
                                            items={types}
                                            name="type"
                                            value={field.value}
                                            onValueChange={field.onChange}
                                            disabled={isSubmitting}
                                        >
                                            <SelectTrigger
                                                id="type-trigger"
                                                aria-invalid={fieldState.invalid}
                                                className="cursor-pointer w-full p-5 h-13 rounded-xl border border-border bg-card text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                            >
                                                <SelectValue placeholder="Select type"/>
                                            </SelectTrigger>
                                            <SelectContent alignItemWithTrigger={false}>
                                                <SelectGroup>
                                                    {types.map((item) => (
                                                        <SelectItem key={item.value} value={item.value} className="cursor-pointer">{item.label}</SelectItem>
                                                    ))}
                                                </SelectGroup>
                                            </SelectContent>
                                        </Select>
                                        {fieldState.invalid && (
                                            <FieldError id="type-error" errors={[fieldState.error]} />
                                        )}
                                    </Field>
                                )}
                            />
                            <Controller
                                name="receiver"
                                control={control}
                                render={({ field, fieldState }) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel
                                            htmlFor="receiver"
                                            className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                        >
                                            Receiver
                                        </FieldLabel>
                                        {type === "purchase" ? (
                                            <Select
                                                items={suppliers}
                                                name="receiver"
                                                value={field.value}
                                                onValueChange={field.onChange}
                                                disabled={isSubmitting}
                                            >
                                                <SelectTrigger
                                                    id="receiver-trigger"
                                                    aria-invalid={fieldState.invalid}
                                                    className="cursor-pointer w-full p-5 h-13 rounded-xl border border-border bg-card text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                                >
                                                    <SelectValue placeholder="Select supplier"/>
                                                </SelectTrigger>
                                                <SelectContent alignItemWithTrigger={false}>
                                                    <SelectGroup>
                                                        {suppliers.map((item) => (
                                                            <SelectItem key={item.value} value={item.value} className="cursor-pointer">{item.label}</SelectItem>
                                                        ))}
                                                    </SelectGroup>
                                                </SelectContent>
                                            </Select>
                                            ) : (
                                            <Input
                                                noRing
                                                {...field}
                                                type="text"
                                                id="receiver"
                                                className="w-full p-5 rounded-xl border border-border bg-card text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                                placeholder="Enter receiver name"
                                                disabled={isSubmitting}
                                                aria-label="receiver"
                                                aria-invalid={fieldState.invalid}
                                                aria-describedby={fieldState.invalid ? "receiver-error" : undefined}
                                            />
                                        )}
                                        {fieldState.invalid && (
                                            <FieldError id="receiver-error" errors={[fieldState.error]} />
                                        )}
                                    </Field>
                                )}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <Controller
                                name="amount"
                                control={control}
                                render={({ field, fieldState }) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel
                                            htmlFor="amount"
                                            className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                        >
                                            Amount
                                        </FieldLabel>
                                        <Input
                                            noRing
                                            {...field}
                                            type="number"
                                            id="amount"
                                            className="w-full p-5 rounded-xl border border-border bg-card text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                            placeholder="10000"
                                            disabled={isSubmitting}
                                            aria-label="amount"
                                            aria-invalid={fieldState.invalid}
                                            aria-describedby={fieldState.invalid ? "amount-error" : undefined}
                                        />
                                        {fieldState.invalid && (
                                            <FieldError id="amount-error" errors={[fieldState.error]} />
                                        )}
                                    </Field>
                                )}
                            />
                            <Controller
                                name="date"
                                control={control}
                                render={({ field, fieldState }) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel
                                            htmlFor="date"
                                            className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                        >
                                            Date
                                        </FieldLabel>
                                        <Input
                                            noRing
                                            {...field}
                                            type="date"
                                            id="date"
                                            className="w-full p-5 rounded-xl border border-border bg-card text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                            placeholder="select date"
                                            disabled={isSubmitting}
                                            aria-label="date"
                                            aria-invalid={fieldState.invalid}
                                            aria-describedby={fieldState.invalid ? "date-error" : undefined}
                                        />
                                        {fieldState.invalid && (
                                            <FieldError id="date-error" errors={[fieldState.error]} />
                                        )}
                                    </Field>
                                )}
                            />
                        </div>
                        <Controller
                            name="description"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel
                                        htmlFor="description"
                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                    >
                                        Description
                                    </FieldLabel>
                                    <Textarea
                                        value={field.value ?? ""}
                                        onChange={field.onChange}
                                        placeholder="Optional"
                                        className="min-h-30 border-border"
                                        aria-label="description"
                                        aria-invalid={fieldState.invalid}
                                        aria-describedby={
                                            fieldState.invalid ? "description-error" : undefined
                                        }
                                    />
                                    {fieldState.invalid && (
                                        <FieldError id="description-error" errors={[fieldState.error]} />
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
                        className="w-full py-3 mt-6 bg-[#C4A84C] hover:bg-[#B89840] text-[#1A1815] font-bold text-sm transition-colors shadow-md shadow-[#C4A84C]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none"
                    >
                        {isSubmitting ? <Spinner className="h-5 w-5"/> : mode === "edit" ? "Save changes" : "Add expense"}
                    </Button>
                </Field>
            </form>
        </div>
    )
}
export default ExpenseForm