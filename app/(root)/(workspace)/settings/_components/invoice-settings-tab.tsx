'use client'

import {useEffect, useMemo, useState} from "react"
import {Controller, useForm} from "react-hook-form"
import {zodResolver} from "@hookform/resolvers/zod"
import z from "zod"
import {useMutation, useQuery, useQueryClient} from "@tanstack/react-query"
import {toast} from "sonner"
import {Landmark, Smartphone, Plus, Edit2, Trash2, CreditCard} from "lucide-react"
import {Button} from "@/components/ui/button"
import {Input} from "@/components/ui/input"
import {Textarea} from "@/components/ui/textarea"
import {Field, FieldError} from "@/components/ui/field"
import {Skeleton} from "@/components/ui/skeleton"
import {Spinner} from "@/components/ui/spinner"
import {
    AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
    AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
 AlertDialogTrigger} from "@/components/ui/alert-dialog"
import {InvoiceSettingsSchema} from "@/lib/form-schemas"
import {useOrg} from "@/lib/context/org-context"
import {usePermissions, Can} from "@/lib/permissions/client"
import {cn, formatTin, rawTin} from "@/lib/utils"
import {getInvoiceSettingsAction, listPaymentAccountsAction} from "@/lib/actions/invoice-settings/queries"
import {saveInvoiceSettings, addPaymentAccount, editPaymentAccount, removePaymentAccount} from "@/lib/actions/invoice-settings/mutations"
import PaymentAccountDialog, {type PaymentAccountValues} from "./payment-account-dialog"

type SettingsValues = z.infer<typeof InvoiceSettingsSchema>
type Account = Awaited<ReturnType<typeof listPaymentAccountsAction>>[number]

const inputClass = "w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
const labelClass = "text-xs font-semibold text-foreground mb-1.5 block"

const InvoiceSettingsTab = () => {
    const {activeOrganization} = useOrg()
    const orgId = activeOrganization?.id
    const {can} = usePermissions()
    const canEdit = can("settings", "edit")
    const queryClient = useQueryClient()

    const {data: settings, isLoading: loadingSettings} = useQuery({
        queryKey: ["invoice-settings", orgId],
        queryFn: () => getInvoiceSettingsAction(),
        enabled: !!orgId,
        staleTime: 5 * 60 * 1000,
    })

    const {data: accounts = [], isLoading: loadingAccounts} = useQuery({
        queryKey: ["payment-accounts", orgId],
        queryFn: () => listPaymentAccountsAction(),
        enabled: !!orgId,
        staleTime: 5 * 60 * 1000,
    })

    const defaults: SettingsValues = useMemo(() => ({
        businessAddress: settings?.businessAddress ?? "",
        businessTin: settings?.businessTin ?? "",
        businessEmail: settings?.businessEmail ?? "",
        defaultTaxRate: settings?.defaultTaxRate ?? 18,
        defaultNotes: settings?.defaultNotes ?? "",
        invoicePrefix: settings?.invoicePrefix ?? "INV",
    }), [settings])

    const {control, handleSubmit, reset} = useForm<SettingsValues>({
        resolver: zodResolver(InvoiceSettingsSchema),
        mode: "onBlur",
        defaultValues: defaults,
    })

    useEffect(() => { reset(defaults) }, [defaults, reset])

    const {mutate: save, isPending: saving} = useMutation({
        mutationFn: (values: SettingsValues) => saveInvoiceSettings(values),
        onMutate: () => ({toastId: toast.loading("Saving invoice details...")}),
        onSuccess: (_d, _v, ctx) => {
            toast.dismiss(ctx?.toastId)
            toast.success("Invoice details saved")
            queryClient.invalidateQueries({queryKey: ["invoice-settings", orgId]})
        },
        onError: (e, _v, ctx) => { toast.dismiss(ctx?.toastId); toast.error(e.message || "Failed to save") },
    })

    const [addOpen, setAddOpen] = useState(false)
    const [editAccount, setEditAccount] = useState<Account | null>(null)
    const [deleteAccount, setDeleteAccount] = useState<Account | null>(null)

    const invalidateAccounts = () => queryClient.invalidateQueries({queryKey: ["payment-accounts", orgId]})

    const {mutate: add, isPending: adding} = useMutation({
        mutationFn: (v: PaymentAccountValues) => addPaymentAccount(v),
        onMutate: () => {
            const toastId = toast.loading("Adding payment account")
            return { toastId }
        },
        onSuccess: (_data, _values, context) => {
            toast.dismiss(context?.toastId)
            toast.success("Payment account added")
            invalidateAccounts(); setAddOpen(false)
        },
        onError: (_error, _values, context) => toast.dismiss(context?.toastId),
    })

    const {mutate: update, isPending: updating} = useMutation({
        mutationFn: ({id, values}: {id: string; values: PaymentAccountValues}) => editPaymentAccount(id, values),
        onMutate: () => {
            const toastId = toast.loading("Updating payment account")
            return { toastId }
        },
        onSuccess: (_data, _values, context) => {
            toast.dismiss(context?.toastId)
            toast.success("Payment account updated")
            invalidateAccounts(); setEditAccount(null)
        },
        onError: (_error, _values, context) => toast.dismiss(context?.toastId),
    })

    const {mutate: remove, isPending: removing} = useMutation({
        mutationFn: (id: string) => removePaymentAccount(id),
        onMutate: () => {
            const toastId = toast.loading("Removing payment account")
            return { toastId }
        },
        onSuccess: (_data, _values, context) => {
            toast.dismiss(context?.toastId)
            toast.success("Payment account removed")
            invalidateAccounts(); setDeleteAccount(null)
        },
        onError: (_error, _values, context) => toast.dismiss(context?.toastId),
    })

    return (
        <div className="space-y-4">
            {/* Business details */}
            <div className="bg-card shadow-md styled-shape rounded-lg p-6">
                <h3 className="text-sm font-bold text-foreground mb-1">Business details</h3>
                <p className="text-xs text-muted-foreground mb-4">These appear on every invoice. Each invoice keeps a copy from when it was created.</p>

                {loadingSettings ? (
                    <div className="space-y-3">{Array.from({length: 4}).map((_, i) => <Skeleton key={i} className="h-12 w-full styled-shape rounded-lg" />)}</div>
                ) : (
                    <form onSubmit={handleSubmit((v) => save(v))} className="space-y-4">
                        <div>
                            <label className={labelClass}>Business name</label>
                            {/*<div className={cn(inputClass, "flex items-center bg-muted/40 text-muted-foreground")}>{activeOrganization?.name ?? "—"}</div>*/}
                            <Input noRing value={activeOrganization?.name ?? "-"} disabled className={inputClass} placeholder="Plot 45, Nyerere Road, Dar es Salaam" aria-label="business address"/>
                            <p className="text-[11px] text-muted-foreground mt-1">Invoices use your organization name. Change it in the General tab.</p>
                        </div>
                        <div>
                            <label className={labelClass}>Address</label>
                            <Controller name="businessAddress" control={control} render={({field}) => (
                                <Input noRing {...field} value={field.value ?? ""} disabled={!canEdit || saving} className={inputClass} placeholder="Plot 45, Nyerere Road, Dar es Salaam" aria-label="business address"/>
                            )} />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className={labelClass}>TIN</label>
                                <Controller name="businessTin" control={control} render={({field}) => (
                                    <Input noRing {...field} value={formatTin(field.value)} onChange={(e) => field.onChange(rawTin(e.target.value))} inputMode="numeric" disabled={!canEdit || saving} className={inputClass} placeholder="123-456-789" aria-label="business tin"/>
                                )} />
                            </div>
                            <div>
                                <label className={labelClass}>Email</label>
                                <Controller name="businessEmail" control={control} render={({field, fieldState}) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <Input noRing {...field} value={field.value ?? ""} disabled={!canEdit || saving} className={inputClass} placeholder="sales@business.co.tz" aria-label="business email"/>
                                        {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                    </Field>
                                )} />
                            </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className={labelClass}>Default VAT rate (%)</label>
                                <Controller name="defaultTaxRate" control={control} render={({field, fieldState}) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <Input noRing type="number" min={0} max={100} value={field.value ?? 0} onChange={(e) => field.onChange(e.target.value === "" ? 0 : Number(e.target.value))} disabled={!canEdit || saving} className={inputClass} placeholder="18" aria-label="default tax rate"/>
                                        {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                    </Field>
                                )} />
                            </div>
                            <div>
                                <label className={labelClass}>Invoice number prefix</label>
                                <Controller name="invoicePrefix" control={control} render={({field, fieldState}) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <Input noRing {...field} disabled={!canEdit || saving} className={inputClass} placeholder="INV" aria-label="invoice prefix" />
                                        {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                    </Field>
                                )} />
                            </div>
                        </div>
                        <div>
                            <label className={labelClass}>Default notes</label>
                            <Controller name="defaultNotes" control={control} render={({field}) => (
                                <Textarea {...field} value={field.value ?? ""} disabled={!canEdit || saving} className="min-h-16 resize-none border-border" placeholder="Goods remain the property of the seller until paid in full." aria-label="default notes" />
                            )} />
                        </div>
                        <Can resource="settings" action="edit">
                            <div className="flex justify-end pt-2">
                                <Button type="submit" disabled={saving} className="bg-[#214079] hover:bg-[#1A3260] text-white styled-shape rounded-lg px-6 py-5 font-bold text-sm cursor-pointer disabled:opacity-50">
                                    {saving ? <Spinner className="h-5 w-5" /> : "Save changes"}
                                </Button>
                            </div>
                        </Can>
                    </form>
                )}
            </div>

            {/* Payment accounts */}
            <div className="bg-card shadow-md styled-shape rounded-lg p-6">
                <div className="flex items-start justify-between gap-3 mb-4">
                    <div>
                        <h3 className="text-sm font-bold text-foreground mb-1">Payment accounts</h3>
                        <p className="text-xs text-muted-foreground">Bank accounts and mobile-money numbers customers can pay into.</p>
                    </div>
                    <Can resource="settings" action="edit">
                        <Button onClick={() => setAddOpen(true)} className="flex items-center gap-2 bg-[#214079] hover:bg-[#1A3260] text-white styled-shape rounded-lg px-3.5 py-2 text-sm font-semibold cursor-pointer shrink-0">
                            <Plus size={14} /> Add
                        </Button>
                    </Can>
                </div>

                {loadingAccounts ? (
                    <div className="space-y-2">{Array.from({length: 2}).map((_, i) => <Skeleton key={i} className="h-14 w-full styled-shape rounded-lg" />)}</div>
                ) : accounts.length === 0 ? (
                    <div className="flex flex-col items-center text-center py-10">
                        <div className="w-11 h-11 rounded-2xl bg-muted flex items-center justify-center mb-3">
                            <CreditCard size={18} className="text-muted-foreground" />
                        </div>
                        <p className="text-sm font-semibold text-foreground mb-1">No payment accounts yet</p>
                        <p className="text-xs text-muted-foreground">Add one so invoices can show where to pay.</p>
                    </div>
                ) : (
                    <div className="space-y-2">
                        {accounts.map((acc) => (
                            <div key={acc.id} className="flex items-center gap-3 p-3 border border-border styled-shape rounded-lg">
                                <div className={cn("w-9 h-9 styled-shape rounded-lg flex items-center justify-center shrink-0", acc.type === "bank" ? "bg-[#214079]/10 text-[#214079]" : "bg-emerald-500/10 text-emerald-600")}>
                                    {acc.type === "bank" ? <Landmark size={16} /> : <Smartphone size={16} />}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                        <p className="text-sm font-semibold text-foreground truncate">{acc.label}</p>
                                        {acc.showByDefault && <span className="text-[9px] font-semibold text-[#214079] bg-[#214079]/10 px-1.5 py-0.5 rounded-full shrink-0">Default</span>}
                                    </div>
                                    <p className="text-xs text-muted-foreground truncate font-mono">{acc.number}{acc.accountName ? ` · ${acc.accountName}` : ""}</p>
                                </div>
                                <Can resource="settings" action="edit">
                                    <div className="flex items-center gap-1 shrink-0">
                                        <Button onClick={() => setEditAccount(acc)} variant="ghost" size="icon-sm" title="Edit" className="cursor-pointer"><Edit2 size={13} /></Button>
                                        <Button onClick={() => setDeleteAccount(acc)} variant="ghost" size="icon-sm" title="Remove" className="text-destructive hover:bg-destructive/10 cursor-pointer"><Trash2 size={13} /></Button>
                                    </div>
                                </Can>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <PaymentAccountDialog
                open={addOpen}
                onOpenChange={setAddOpen}
                title="Add payment account"
                onSubmit={(v) => add(v)}
                isPending={adding}
            />
            <PaymentAccountDialog
                open={!!editAccount}
                onOpenChange={(o) => !o && setEditAccount(null)}
                title="Edit payment account"
                defaultValues={editAccount ? {
                    id: editAccount.id,
                    type: editAccount.type,
                    label: editAccount.label,
                    accountName: editAccount.accountName ?? "",
                    number: editAccount.number,
                    showByDefault: editAccount.showByDefault,
                } : undefined}
                onSubmit={(v) => editAccount && update({id: editAccount.id, values: v})}
                isPending={updating}
            />

            <AlertDialog open={!!deleteAccount} onOpenChange={(o) => !o && setDeleteAccount(null)}>
                <AlertDialogTrigger className="hidden"/>
                <AlertDialogContent className="styled-shape rounded-lg">
                    <AlertDialogHeader>
                        <AlertDialogTitle>Remove {deleteAccount?.label}?</AlertDialogTitle>
                        <AlertDialogDescription>It won&apos;t be offered on new invoices. Invoices already issued keep their copy.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={removing} className="cursor-pointer styled-shape rounded-lg">Cancel</AlertDialogCancel>
                        <Button onClick={() => deleteAccount && remove(deleteAccount.id)} disabled={removing} className="bg-destructive text-white hover:bg-destructive/90 cursor-pointer styled-shape rounded-lg">
                            {removing ? <Spinner className="h-4 w-4" /> : "Remove"}
                        </Button>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}

export default InvoiceSettingsTab
