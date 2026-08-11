'use client'

import {useEffect, useMemo} from "react"
import {Controller, useFieldArray, useForm, useWatch} from "react-hook-form"
import z from "zod"
import {zodResolver} from "@hookform/resolvers/zod"
import {useMutation, useQuery, useQueryClient} from "@tanstack/react-query"
import {toast} from "sonner"
import {Plus, Trash2, Landmark, Smartphone, Check} from "lucide-react"
import {Button} from "@/components/ui/button"
import {Input} from "@/components/ui/input"
import {Textarea} from "@/components/ui/textarea"
import {Field, FieldError, FieldLabel} from "@/components/ui/field"
import {Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem} from "@/components/ui/select"
import {Spinner} from "@/components/ui/spinner"
import {MotionDiv} from "@/app/(root)/_components/lazy-motion"
import SuccessAnimation from "@/app/(root)/_components/success-animation"
import {InvoicedSaleSchema} from "@/lib/form-schemas"
import {useNetwork} from "@/components/providers/network-provider"
import {useOrg} from "@/lib/context/org-context"
import {formatCurrency, formatTin, rawTin, cn} from "@/lib/utils"
import {listInventory} from "@/lib/actions/hardware/inventory/queries"
import {getInvoiceDraftDefaults} from "@/lib/actions/hardware/invoices/queries"
import {addInvoicedSale} from "@/lib/actions/hardware/invoices/mutations"

type Values = z.input<typeof InvoicedSaleSchema>

const inputClass = "w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
const labelClass = "text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"

const today = () => new Date().toISOString().slice(0, 10)
const plusDays = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10)

interface Props {
    onCompleteChange?: (complete: boolean) => void
    onClose?: () => void
}

const InvoicedSaleForm = ({onCompleteChange, onClose}: Props) => {
    const {isOnline} = useNetwork()
    const {activeOrganization} = useOrg()
    const orgId = activeOrganization?.id
    const queryClient = useQueryClient()

    const {data: inventory = [], isLoading: loadingInventory} = useQuery({
        queryKey: ["inventory", orgId],
        queryFn: () => listInventory(),
        enabled: !!orgId,
        staleTime: 5 * 60 * 1000,
    })

    const {data: defaults} = useQuery({
        queryKey: ["invoice-draft-defaults", orgId],
        queryFn: () => getInvoiceDraftDefaults(),
        enabled: !!orgId,
        staleTime: 5 * 60 * 1000,
    })

    const priceById = useMemo(() => new Map(inventory.map((i) => [i.id, i.sellingPrice])), [inventory])
    const accounts = defaults?.accounts ?? []
    const taxRate = defaults?.defaultTaxRate ?? 18

    const {control, handleSubmit, setValue, formState: {isValid}} = useForm<Values>({
        resolver: zodResolver(InvoicedSaleSchema),
        mode: "onChange",
        defaultValues: {
            customerName: "",
            customerPhone: "",
            customerTin: "",
            date: today(),
            dueDate: plusDays(14),
            status: "completed",
            notes: "",
            lines: [{inventoryItemId: "", quantity: 1}],
            paymentAccountIds: [],
        },
    })

    const {fields, append, remove} = useFieldArray({control, name: "lines"})

    // Once settings load, pre-check the default-on accounts and prefill notes.
    useEffect(() => {
        if (!defaults) return
        setValue("paymentAccountIds", defaults.accounts.filter((a) => a.showByDefault).map((a) => a.id))
        if (defaults.defaultNotes) setValue("notes", defaults.defaultNotes)
    }, [defaults, setValue])

    const watchedLines = useWatch({control, name: "lines"})
    const watchedStatus = useWatch({control, name: "status"})
    const subtotal = (watchedLines ?? []).reduce((s, l) => s + (priceById.get(l?.inventoryItemId ?? "") ?? 0) * Number(l?.quantity || 0), 0)
    const tax = Math.round((subtotal * taxRate) / 100)
    const total = subtotal + tax

    const {mutate, isPending, isSuccess} = useMutation({
        mutationFn: (values: Values) => addInvoicedSale(values as z.infer<typeof InvoicedSaleSchema>),
        onMutate: () => ({toastId: toast.loading("Creating invoice...")}),
        onSuccess: (result, _v, ctx) => {
            toast.dismiss(ctx?.toastId)
            if (!result.ok) {
                if (result.reason === "insufficient-stock") {
                    toast.error(`Not enough stock: ${result.shortfalls.map((s) => `${s.product} (${s.available} left, ${s.requested} needed)`).join("; ")}`)
                } else if (result.reason === "unknown-products") {
                    toast.error("A selected product is no longer available. Refresh and try again.")
                } else {
                    toast.error("Add at least one product.")
                }
                return
            }
            onCompleteChange?.(true)
            toast.success(`Invoice ${result.invoiceNumber} created`)
            queryClient.invalidateQueries({queryKey: ["sales", orgId]})
            queryClient.invalidateQueries({queryKey: ["inventory", orgId]})
            queryClient.invalidateQueries({queryKey: ["invoices", orgId]})
            queryClient.invalidateQueries({queryKey: ["activities", orgId]})
        },
        onError: (e, _v, ctx) => { toast.dismiss(ctx?.toastId); toast.error(e.message || "Failed to create invoice") },
    })

    if (isSuccess) {
        return (
            <MotionDiv initial={{opacity: 0, scale: 0.9}} animate={{opacity: 1, scale: 1}} transition={{duration: 0.4}} className="text-center py-10">
                <div className="inline-flex items-center justify-center"><SuccessAnimation /></div>
                <h2 className="text-2xl font-bold mb-2 text-ring">Invoice created!</h2>
                <p className="text-muted-foreground mb-6">The sale was recorded and its invoice generated. Find it under Invoices.</p>
                <Button onClick={onClose} className="styled-shape rounded-lg bg-ring hover:bg-[#1A3260] text-white text-sm cursor-pointer">Close</Button>
            </MotionDiv>
        )
    }

    return (
        <div className="max-h-[70vh] overflow-y-auto px-1 py-1">
            <form onSubmit={handleSubmit((v) => mutate(v))} className="space-y-4">
                {/* Customer */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Controller name="customerName" control={control} render={({field, fieldState}) => (
                        <Field data-invalid={fieldState.invalid} className="sm:col-span-2">
                            <FieldLabel className={labelClass}>Customer</FieldLabel>
                            <Input noRing {...field} className={inputClass} placeholder="Customer or company name" disabled={isPending} aria-label="customer name"/>
                            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                        </Field>
                    )} />
                    <Controller name="customerPhone" control={control} render={({field}) => (
                        <Field>
                            <FieldLabel className={labelClass}>Phone (optional)</FieldLabel>
                            <Input noRing {...field} value={field.value ?? ""} className={inputClass} placeholder="+255 712 345 678" disabled={isPending} aria-label="customer phone"/>
                        </Field>
                    )} />
                    <Controller name="customerTin" control={control} render={({field}) => (
                        <Field>
                            <FieldLabel className={labelClass}>TIN (optional)</FieldLabel>
                            <Input noRing {...field} value={formatTin(field.value)} onChange={(e) => field.onChange(rawTin(e.target.value))} inputMode="numeric" className={inputClass} placeholder="123-456-789" disabled={isPending} aria-label="tin"/>
                        </Field>
                    )} />
                </div>

                {/* Line items */}
                <div>
                    <FieldLabel className={labelClass}>Products</FieldLabel>
                    <div className="space-y-2">
                        {fields.map((f, i) => (
                            <div key={f.id} className="flex items-start gap-2">
                                <Controller name={`lines.${i}.inventoryItemId`} control={control} render={({field, fieldState}) => (
                                    <Field data-invalid={fieldState.invalid} className="flex-1">
                                        <Select items={inventory.map((it) => ({label: it.name, value: it.id}))} value={field.value} onValueChange={field.onChange} disabled={isPending}>
                                            <SelectTrigger className="cursor-pointer w-full p-5 h-13 styled-shape rounded-lg border border-border bg-background text-foreground text-sm">
                                                <SelectValue placeholder="Select product" />
                                            </SelectTrigger>
                                            <SelectContent alignItemWithTrigger={false} className="styled-shape rounded-lg">
                                                {loadingInventory ? (
                                                    <SelectItem disabled value="loading">Loading...</SelectItem>
                                                ) : inventory.length === 0 ? (
                                                    <SelectItem disabled value="none">No products</SelectItem>
                                                ) : (
                                                    <SelectGroup>
                                                        {inventory.map((it) => (
                                                            <SelectItem key={it.id} value={it.id} className="cursor-pointer">{it.name}</SelectItem>
                                                        ))}
                                                    </SelectGroup>
                                                )}
                                            </SelectContent>
                                        </Select>
                                    </Field>
                                )} />
                                <Controller name={`lines.${i}.quantity`} control={control} render={({field}) => (
                                    <Input noRing type="number" min={1} value={field.value} onChange={(e) => field.onChange(e.target.value === "" ? 0 : Number(e.target.value))} className={cn(inputClass, "w-24 shrink-0")} placeholder="Qty" disabled={isPending} aria-label="Quantity" />
                                )} />
                                <Button type="button" variant="ghost" size="icon-sm" onClick={() => fields.length > 1 && remove(i)} disabled={fields.length === 1 || isPending} className="mt-1.5 text-destructive hover:bg-destructive/10 cursor-pointer disabled:opacity-30" title="Remove line">
                                    <Trash2 size={14} />
                                </Button>
                            </div>
                        ))}
                    </div>
                    <Button type="button" onClick={() => append({inventoryItemId: "", quantity: 1})} disabled={isPending} className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-[#214079] bg-transparent hover:bg-[#214079]/8 styled-shape rounded-lg px-2.5 py-1.5 cursor-pointer">
                        <Plus size={13} /> Add product
                    </Button>
                </div>

                {/* Date / due / status — a due date only makes sense while the invoice is unpaid */}
                <div className={cn("grid grid-cols-1 gap-4", watchedStatus === "pending" && "grid-cols-2")}>
                    <Controller name="date" control={control} render={({field}) => (
                        <Field>
                            <FieldLabel className={labelClass}>Date</FieldLabel>
                            <Input noRing {...field} type="date" className={inputClass} disabled={isPending} aria-label="date" />
                        </Field>
                    )} />
                    {watchedStatus === "pending" && (
                        <Controller name="dueDate" control={control} render={({field}) => (
                            <Field>
                                <FieldLabel className={labelClass}>Due date</FieldLabel>
                                <Input noRing {...field} type="date" className={inputClass} disabled={isPending} aria-label="due date" />
                            </Field>
                        )} />
                    )}
                </div>
                <Controller name="status" control={control} render={({field}) => (
                    <Field>
                        <FieldLabel className={labelClass}>Payment</FieldLabel>
                        <Select value={field.value} onValueChange={field.onChange} disabled={isPending}>
                            <SelectTrigger className="cursor-pointer w-full p-5 h-13 styled-shape rounded-lg border border-border bg-background text-foreground text-sm">
                                <SelectValue placeholder="Status" />
                            </SelectTrigger>
                            <SelectContent alignItemWithTrigger={false} className="styled-shape rounded-lg">
                                <SelectGroup>
                                    <SelectItem value="completed" className="cursor-pointer">Paid (completed)</SelectItem>
                                    <SelectItem value="pending" className="cursor-pointer">Unpaid (pending)</SelectItem>
                                </SelectGroup>
                            </SelectContent>
                        </Select>
                    </Field>
                )} />

                {/* Payment accounts */}
                {accounts.length > 0 && (
                    <div>
                        <FieldLabel className={labelClass}>Show payment accounts on invoice</FieldLabel>
                        <Controller name="paymentAccountIds" control={control} render={({field}) => (
                            <div className="space-y-1.5">
                                {accounts.map((acc) => {
                                    const checked = (field.value ?? []).includes(acc.id)
                                    return (
                                        <button type="button" key={acc.id} onClick={() => field.onChange(checked ? (field.value ?? []).filter((id) => id !== acc.id) : [...(field.value ?? []), acc.id])} className="w-full flex items-center gap-2.5 p-2.5 border border-border styled-shape rounded-lg cursor-pointer text-left">
                                            <span className={cn("w-4 h-4 rounded border flex items-center justify-center shrink-0", checked ? "bg-[#214079] border-[#214079]" : "border-border")}>
                                                {checked && <Check size={11} className="text-white" strokeWidth={3} />}
                                            </span>
                                            <span className={cn("w-7 h-7 styled-shape rounded-md flex items-center justify-center shrink-0", acc.type === "bank" ? "bg-[#214079]/10 text-[#214079]" : "bg-emerald-500/10 text-emerald-600")}>
                                                {acc.type === "bank" ? <Landmark size={13} /> : <Smartphone size={13} />}
                                            </span>
                                            <span className="flex-1 min-w-0">
                                                <span className="block text-sm font-medium text-foreground truncate">{acc.label}</span>
                                                <span className="block text-xs text-muted-foreground truncate font-mono">{acc.number}</span>
                                            </span>
                                        </button>
                                    )
                                })}
                            </div>
                        )} />
                    </div>
                )}

                <Controller name="notes" control={control} render={({field}) => (
                    <Field>
                        <FieldLabel className={labelClass}>Notes (optional)</FieldLabel>
                        <Textarea {...field} value={field.value ?? ""} className="min-h-14 resize-none border-border" placeholder="Shown on the invoice" disabled={isPending} aria-label="notes" />
                    </Field>
                )} />

                {/* Totals preview */}
                <div className="bg-muted/40 styled-shape rounded-lg p-3.5 space-y-1.5">
                    <div className="flex justify-between text-sm text-muted-foreground"><span>Subtotal</span><span className="font-mono">{formatCurrency(subtotal)}</span></div>
                    <div className="flex justify-between text-sm text-muted-foreground"><span>VAT ({taxRate}%)</span><span className="font-mono">{formatCurrency(tax)}</span></div>
                    <div className="flex justify-between text-sm font-bold text-foreground pt-1.5 border-t border-border"><span>Total</span><span className="font-mono">{formatCurrency(total)}</span></div>
                </div>

                <Button type="submit" disabled={isPending || !isValid || !isOnline} className="w-full styled-shape rounded-lg py-5 bg-[#214079] hover:bg-[#1A3260] text-white font-bold text-sm transition-colors shadow-md cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-95">
                    {isPending ? <Spinner className="h-5 w-5" /> : "Record sale & create invoice"}
                </Button>
                {!isOnline && <p className="text-xs text-yellow-600 font-medium text-center">You must be online to perform this action</p>}
            </form>
        </div>
    )
}

export default InvoicedSaleForm
