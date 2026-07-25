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
import { Textarea } from "@/components/ui/textarea";
import {useNetwork} from "@/components/providers/network-provider";
import {addExpense, updateExpense} from "@/lib/actions/expenses/mutations";
import { toast } from "sonner";
import {useOrg} from "@/lib/context/org-context";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {useEffect, useState } from "react";
import SuccessAnimation from "@/app/(root)/_components/success-animation";
import {AnimatePresence, MotionDiv} from "@/app/(root)/_components/lazy-motion";
import {listStaff} from "@/lib/actions/staff/queries";
import {Roles} from "@/types/utils";

export type ExpensesValues = z.input<typeof ExpenseSchema>

interface ExpenseFormProps {
    mode: "add" | "edit"
    orgType: "lodge" | "hardware"
    defaultValues?: ExpensesValues
    onCompleteChange?: (isComplete: boolean) => void
    onClose?: () => void
}

const ExpenseForm = ({ mode, orgType, defaultValues, onCompleteChange, onClose }: ExpenseFormProps) => {
    const {isOnline} = useNetwork()
    const {activeOrganization, role} = useOrg()
    const [isComplete, setIsComplete] = useState(false)
    const orgId = activeOrganization?.id

    const { control, handleSubmit, reset, setValue } = useForm<ExpensesValues>({
        resolver: zodResolver(ExpenseSchema),
        defaultValues: defaultValues ?? {
            type: "expense",
            receiver: "",
            employeeId: "",
            amount: 0,
            date: "",
            description: "",
        }
    })

    const type = useWatch({ control, name: "type" })
    const amount = useWatch({ control, name: "amount" })
    const date = useWatch({ control, name: "date" })
    const description = useWatch({ control, name: "description" })
    const receiver = useWatch({ control, name: "receiver" })
    const salary = useWatch({ control, name: "employeeId" })
    const recipientCheck = type === 'expense' ? receiver : salary


    const isEmpty = !!(amount && date && description && recipientCheck)

    useEffect(() => {
        if (type === "expense") {
            setValue("employeeId", "")
        } else if (type === "salary") {
            setValue("receiver", "")
        }
    }, [type, setValue])

    const {data: staffList = [], isLoading: loadingStaff} = useQuery({
        queryKey: ["staff", orgId],
        queryFn: () => listStaff(role as Roles),
        enabled: !!orgId,
        staleTime: Infinity,
    })

    const staff = staffList.map((item) => ({
        label: item.name,
        value: item.id,
    }))

    const types = [
        { label: "Expense", value: "expense" },
        { label: "Salary", value: "salary" },
    ]

    const queryClient = useQueryClient()
    const {mutate: recordExpenseMutation, isPending: recordingExpense} = useMutation({
        mutationKey: ["record-expense"],
        mutationFn: ({ values, orgType }: { values: ExpensesValues, orgType: string }) => addExpense(values, orgType, role as Roles),
        onMutate: (values) => {
            const toastId = toast.loading(`Recording ${values.values.type}...`)
            return {toastId}
        },
        onSuccess: (_data, values, context) => {
            toast.dismiss(context?.toastId)
            setIsComplete(true);
            onCompleteChange?.(true)
            toast.success(`${values.values.type} recorded successfully`)
            queryClient.invalidateQueries({ queryKey: ["expenses", orgId]})
            queryClient.invalidateQueries({ queryKey: ['activities', orgId]})
        },
        onError: (error, _values, context) => {
            toast.dismiss(context?.toastId)
            toast.error(error.message || "Failed to record expense")
        },
    })

    const {mutate: updateExpenseMutation, isPending: updatingExpense} = useMutation({
        mutationKey: ["update-expense"],
        mutationFn: ({ values, orgType }: { values: ExpensesValues, orgType: string }) => updateExpense(values, orgType, role as Roles),
        onMutate: (values) => {
            const toastId = toast.loading(`Updating ${values.values.type}...`)
            return {toastId}
        },
        onSuccess: (_data, _values, context) => {
            toast.dismiss(context?.toastId)
            setIsComplete(true);
            onCompleteChange?.(true)
            toast.success("Expense updated successfully")
            queryClient.invalidateQueries({ queryKey: ["expenses", orgId]})
            queryClient.invalidateQueries({ queryKey: ['activities', orgId]})
        },
        onError: (error, _values, context) => {
            toast.dismiss(context?.toastId)
            toast.error(error.message || "Failed to update expense")
        },
    })

    const onSubmit = (values: ExpensesValues) => {
        if (mode === "edit") return updateExpenseMutation({values, orgType})
        recordExpenseMutation({values, orgType})
    }

    const resetAll = () => {
        setIsComplete(false);
        onCompleteChange?.(false)
        reset(defaultValues)
    }

    return (
        <div className="max-h-[70vh] overflow-y-auto px-1 py-1">
            {!isComplete ? (
                <AnimatePresence>
                    <MotionDiv
                        initial="hidden"
                        animate="visible"
                        exit="exit"
                        transition={{duration: 0.3}}
                    >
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
                                                        disabled={recordingExpense || updatingExpense}
                                                    >
                                                        <SelectTrigger
                                                            id="type-trigger"
                                                            aria-invalid={fieldState.invalid}
                                                            className="cursor-pointer w-full p-5 h-13 styled-shape rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        >
                                                            <SelectValue placeholder="Select type"/>
                                                        </SelectTrigger>
                                                        <SelectContent alignItemWithTrigger={false} className="styled-shape rounded-lg">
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
                                        {type === "expense" && (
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
                                                        <Input
                                                            noRing
                                                            {...field}
                                                            value={field.value ?? ""}
                                                            type="text"
                                                            id="receiver"
                                                            className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                            placeholder="Enter receiver name"
                                                            disabled={recordingExpense || updatingExpense}
                                                            aria-label="receiver"
                                                            aria-invalid={fieldState.invalid}
                                                            aria-describedby={fieldState.invalid ? "receiver-error" : undefined}
                                                        />
                                                        {fieldState.invalid && (
                                                            <FieldError id="receiver-error" errors={[fieldState.error]} />
                                                        )}
                                                    </Field>
                                                )}
                                            />
                                        )}
                                        {type === "salary" && (
                                            <Controller
                                                name="employeeId"
                                                control={control}
                                                render={({ field, fieldState }) => (
                                                    <Field data-invalid={fieldState.invalid}>
                                                        <FieldLabel
                                                            htmlFor="employee-id"
                                                            className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                        >
                                                            Staff Member
                                                        </FieldLabel>
                                                        <Select
                                                            items={staff}
                                                            name="employee-id"
                                                            value={field.value}
                                                            onValueChange={field.onChange}
                                                            disabled={recordingExpense || updatingExpense}
                                                        >
                                                            <SelectTrigger
                                                                id="employee-id-trigger"
                                                                aria-invalid={fieldState.invalid}
                                                                className="cursor-pointer w-full p-5 h-13 styled-shape rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                            >
                                                                <SelectValue placeholder="Select staff member"/>
                                                            </SelectTrigger>
                                                            <SelectContent alignItemWithTrigger={false} className="styled-shape rounded-lg">
                                                                {loadingStaff ? (
                                                                    <SelectItem disabled value="loading">Loading...</SelectItem>
                                                                ) : staff.length === 0 ? (
                                                                    <SelectItem disabled value="none">No staff members found</SelectItem>
                                                                ) : (
                                                                    <SelectGroup>
                                                                        {staff.map((item) => (
                                                                            <SelectItem key={item.value} value={item.value} className="cursor-pointer">{item.label}</SelectItem>
                                                                        ))}
                                                                    </SelectGroup>
                                                                )}
                                                            </SelectContent>
                                                        </Select>
                                                        {fieldState.invalid && (
                                                            <FieldError id="employee-id-error" errors={[fieldState.error]} />
                                                        )}
                                                    </Field>
                                                )}
                                            />
                                        )}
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
                                                        value={(field.value as number) ?? ""}
                                                        onChange={(e) => field.onChange(Number(e.target.value))}
                                                        id="amount"
                                                        className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        placeholder="10000"
                                                        disabled={recordingExpense || updatingExpense}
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
                                                        className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        placeholder="select date"
                                                        disabled={recordingExpense || updatingExpense}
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
                                                    Description <span className="italic text-muted-foreground/90 font-medium lowercase">(Optional)</span>
                                                </FieldLabel>
                                                <Textarea
                                                    noRing
                                                    value={field.value ?? ""}
                                                    onChange={field.onChange}
                                                    placeholder="Describe the expense"
                                                    className="min-h-30 border-border bg-background styled-shape rounded-lg"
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
                            <Field className="flex flex-col items-end gap-3 pt-4">
                                <Button
                                    type="submit"
                                    disabled={recordingExpense || updatingExpense || !isEmpty || !isOnline}
                                    className="styled-shape rounded-lg w-full py-5 mt-6 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] font-bold text-sm transition-colors shadow-md shadow-[#214079]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-95 active:translate-y-0.5 active:shadow-sm"
                                >
                                    {(recordingExpense || updatingExpense) ? <Spinner className="h-5 w-5"/> : mode === "edit" ? "Save changes" : "Add expense"}
                                </Button>
                                {!isOnline && (
                                    <p className="text-xs text-yellow-600 font-medium">
                                        You must be online to perform this action
                                    </p>
                                )}
                            </Field>
                        </form>
                    </MotionDiv>
                </AnimatePresence>
            ) : (
                <MotionDiv
                    initial={{opacity: 0, scale: 0.9}}
                    animate={{opacity: 1, scale: 1}}
                    transition={{duration: 0.5}}
                    className="text-center py-10"
                >
                    <div className="inline-flex items-center justify-center">
                        <SuccessAnimation/>
                    </div>
                    <h2 className="text-2xl font-bold mb-2 text-ring">
                        {mode === "edit" ? "Expense updated!" : "Expense recorded!"}
                    </h2>
                    <p className="text-muted-foreground mb-6">
                        {mode === "edit"
                            ? "The expense details have been updated."
                            : "The expense details have been recorded. You can close this dialog or add another one."}
                    </p>
                    {mode === "add" ? (
                        <Button
                            className="styled-shape rounded-lg bg-ring hover:bg-[#1A3260] text-white text-sm transition-colors shadow-sm active:scale-95 active:translate-y-0.5 active:shadow-sm cursor-pointer"
                            onClick={resetAll}
                        >
                            Record Another
                        </Button>
                    ) : (
                        <Button
                            className="styled-shape rounded-lg bg-ring hover:bg-[#1A3260] text-white text-sm transition-colors shadow-sm active:scale-95 active:translate-y-0.5 active:shadow-sm cursor-pointer"
                            onClick={onClose}
                        >
                            Close
                        </Button>
                    )}
                </MotionDiv>
            )}
        </div>
    )
}
export default ExpenseForm