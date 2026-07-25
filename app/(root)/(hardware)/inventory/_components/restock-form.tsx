'use client'

import {Controller, useForm, useWatch} from "react-hook-form";
import z from "zod";
import {RestockSchema} from "@/lib/form-schemas";
import {zodResolver} from "@hookform/resolvers/zod";
import {Field, FieldError, FieldGroup, FieldLabel, FieldSet} from "@/components/ui/field";
import {Input} from "@/components/ui/input";
import {Button} from "@/components/ui/button";
import {Spinner} from "@/components/ui/spinner";
import {useState} from "react";
import {useNetwork} from "@/components/providers/network-provider";
import {useOrg} from "@/lib/context/org-context";
import {useMutation, useQuery, useQueryClient} from "@tanstack/react-query";
import {toast} from "sonner";
import {AnimatePresence, MotionDiv} from "@/app/(root)/_components/lazy-motion";
import SuccessAnimation from "@/app/(root)/_components/success-animation";
import {formatCurrency} from "@/lib/utils";
import {inventoryItem} from "@/drizzle/schema/inventory-item-schema";
import {restockInventory} from "@/lib/actions/hardware/inventory/mutations";
import {listSuppliers} from "@/lib/actions/hardware/suppliers/queries";
import {Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select";
import {Roles} from "@/types/utils";

export type RestockValues = z.input<typeof RestockSchema>

interface RestockFormProps {
    item: typeof inventoryItem.$inferInsert
    onCompleteChange?: (isComplete: boolean) => void
    onClose?: () => void
}

const RestockForm = ({ item, onCompleteChange, onClose }: RestockFormProps) => {
    const {isOnline} = useNetwork()
    const {activeOrganization, role} = useOrg()
    const [isComplete, setIsComplete] = useState(false)
    const orgId = activeOrganization?.id

    const { control, handleSubmit } = useForm<RestockValues>({
        resolver: zodResolver(RestockSchema),
        mode: "onBlur",
        defaultValues: {
            inventoryItemId: item.id,
            supplierId: item.supplierId ?? "",
            quantity: 0,
            date: "",
        }
    })

    const date = useWatch({ control, name: "date" })
    const supplierId = useWatch({ control, name: "supplierId" })
    const quantity = useWatch({ control, name: "quantity" })
    const estimatedCost = item.buyingPrice * (Number(quantity) || 0)

    const isEmpty = !!(date && supplierId && quantity)

    const {data: supplierList = [], isLoading: loadingSuppliers} = useQuery({
        queryKey: ['suppliers', orgId],
        queryFn: () => listSuppliers(role as Roles),
        enabled: !!orgId,
        staleTime: 7 * 24 * 60 * 60 * 1000,
    })

    const suppliers = supplierList.map((supplier) => (
        { label: supplier.name, value: supplier.id }
    ))

    const queryClient = useQueryClient()
    const {mutate: restockMutation, isPending: restocking} = useMutation({
        mutationKey: ["restock-inventory", orgId, item.id],
        mutationFn: (values: RestockValues) => restockInventory(values, role as Roles),
        onMutate: () => {
            const toastId = toast.loading(`Restocking ${item.name}...`)
            return { toastId }
        },
        onSuccess: (_data, _values, context) => {
            toast.dismiss(context?.toastId)
            setIsComplete(true)
            onCompleteChange?.(true)
            toast.success(`${item.name} restocked successfully`)
            queryClient.invalidateQueries({ queryKey: ["inventory", orgId] })
            queryClient.invalidateQueries({ queryKey: ["expenses", orgId] })
            queryClient.invalidateQueries({ queryKey: ['activities', orgId] })
        },
        onError: (_error, _values, context) => {
            toast.dismiss(context?.toastId)
        },
    })

    const onSubmit = (values: RestockValues) => {
        restockMutation(values)
    }

    return (
        <div className="max-h-[70vh] overflow-y-auto px-1 py-1">
            {!isComplete ? (
                <AnimatePresence>
                    <MotionDiv initial="hidden" animate="visible" exit="exit" transition={{duration: 0.3}}>
                        <form onSubmit={handleSubmit(onSubmit)}>
                            <FieldGroup>
                                <FieldSet>
                                    <div className="flex items-center justify-between p-4 bg-muted/30 styled-shape rounded-lg mb-1">
                                        <div>
                                            <p className="text-sm font-semibold text-foreground">{item.name}</p>
                                            <p className="text-xs text-muted-foreground">
                                                {item.units} {item.measurement} in stock · {formatCurrency(item.buyingPrice)}/unit
                                            </p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <Controller
                                            name="quantity"
                                            control={control}
                                            render={({ field, fieldState }) => (
                                                <Field data-invalid={fieldState.invalid}>
                                                    <FieldLabel
                                                        htmlFor="quantity"
                                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                    >
                                                        Quantity to add
                                                    </FieldLabel>
                                                    <Input
                                                        noRing
                                                        {...field}
                                                        type="number"
                                                        value={field.value}
                                                        onChange={(e) => field.onChange(Number(e.target.value))}
                                                        id="quantity"
                                                        className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        placeholder="50"
                                                        disabled={restocking}
                                                        aria-label="quantity to add"
                                                        aria-invalid={fieldState.invalid}
                                                        aria-describedby={fieldState.invalid ? "quantity-error" : undefined}
                                                    />
                                                    {fieldState.invalid && (
                                                        <FieldError id="quantity-error" errors={[fieldState.error]} />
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
                                                        disabled={restocking}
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
                                        name="supplierId"
                                        control={control}
                                        render={({ field, fieldState }) => (
                                            <Field data-invalid={fieldState.invalid}>
                                                <FieldLabel
                                                    htmlFor="supplier-id"
                                                    className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                >
                                                    Supplier
                                                </FieldLabel>
                                                <Select
                                                    items={suppliers}
                                                    name="supplier-id"
                                                    value={field.value}
                                                    onValueChange={field.onChange}
                                                    disabled={loadingSuppliers}
                                                >
                                                    <SelectTrigger
                                                        id="supplier-id-trigger"
                                                        aria-invalid={fieldState.invalid}
                                                        className="cursor-pointer w-full p-5 h-13 styled-shape rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                    >
                                                        <SelectValue placeholder="Select supplier-id"/>
                                                    </SelectTrigger>
                                                    <SelectContent alignItemWithTrigger={false} className="rounded-lg styled-shape">
                                                        <SelectGroup>
                                                            {loadingSuppliers ? (
                                                                <SelectItem disabled value="loading">Loading...</SelectItem>
                                                            ) : suppliers.length === 0 ? (
                                                                <SelectItem value="none">No suppliers found</SelectItem>
                                                            ) : (
                                                                suppliers.map((supplier) => (
                                                                    <SelectItem key={supplier.value} value={supplier.value} className="cursor-pointer">{supplier.label}</SelectItem>
                                                                ))
                                                            )}
                                                        </SelectGroup>
                                                    </SelectContent>
                                                </Select>
                                                {fieldState.invalid && (
                                                    <FieldError id="supplier-id-error" errors={[fieldState.error]} />
                                                )}
                                            </Field>
                                        )}
                                    />

                                    <div className="flex items-center justify-between p-4 bg-[#214079]/8 styled-shape rounded-lg">
                                        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Estimated cost</span>
                                        <span className="text-sm font-bold text-[#214079] font-mono">{formatCurrency(estimatedCost)}</span>
                                    </div>
                                </FieldSet>
                            </FieldGroup>
                            <Field className="flex flex-col items-end gap-3 pt-4">
                                <Button
                                    type="submit"
                                    disabled={restocking || !isEmpty || !isOnline}
                                    className="w-full styled-shape rounded-lg py-5 mt-6 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] font-bold text-sm transition-colors shadow-md shadow-[#214079]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-95 active:translate-y-0.5 active:shadow-sm"
                                >
                                    {restocking ? <Spinner className="h-5 w-5"/> : "Restock"}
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
                    <h2 className="text-2xl font-bold mb-2 text-ring">Stock added!</h2>
                    <p className="text-muted-foreground mb-6">
                        {item.name} has been restocked and the purchase recorded in expenses.
                    </p>
                    <Button
                        className="styled-shape rounded-lg bg-ring hover:bg-[#1A3260] text-white text-sm transition-colors shadow-sm active:scale-95 active:translate-y-0.5 active:shadow-sm cursor-pointer"
                        onClick={onClose}
                    >
                        Close
                    </Button>
                </MotionDiv>
            )}
        </div>
    )
}
export default RestockForm