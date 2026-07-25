'use client'

import {Controller, useForm, useWatch} from "react-hook-form";
import z from "zod";
import {SalesSchema} from "@/lib/form-schemas";
import {zodResolver} from "@hookform/resolvers/zod";
import {Field, FieldError, FieldGroup, FieldLabel, FieldSet} from "@/components/ui/field";
import {Input} from "@/components/ui/input";
import {Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem} from "@/components/ui/select";
import {Button} from "@/components/ui/button";
import {Spinner} from "@/components/ui/spinner";
import {MEASUREMENTS} from "@/constants/utils";
import {useCallback, useEffect, useState } from "react";
import {useNetwork} from "@/components/providers/network-provider";
import {useOrg} from "@/lib/context/org-context";
import {useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {AnimatePresence, MotionDiv} from "@/app/(root)/_components/lazy-motion";
import SuccessAnimation from "@/app/(root)/_components/success-animation";
import {addSale, updateSale} from "@/lib/actions/hardware/sales/mutations";
import {Roles, SaleResult} from "@/types/utils";
import {listInventory} from "@/lib/actions/hardware/inventory/queries";

export type SalesValues = z.input<typeof SalesSchema>

type SaleFailure = Extract<SaleResult, { ok: false }>

const failureMessage = (result: SaleFailure) => {
    if (result.reason === "product-not-found") return "That product is no longer available."
    if (result.available === 0) return `${result.productName} is out of stock.`
    return `Not enough stock for ${result.productName}. Only ${result.available} left.`
}

interface SalesFormProps {
    mode: "add" | "edit"
    defaultValues?: SalesValues
    onCompleteChange?: (isComplete: boolean) => void
    onClose?: () => void
}

const SalesForm = ({ mode, defaultValues, onCompleteChange, onClose }: SalesFormProps) => {
    const {isOnline} = useNetwork()
    const {activeOrganization, role} = useOrg()
    const [isComplete, setIsComplete] = useState<boolean>(false)

    console.log({isComplete})

    const { control, handleSubmit, setValue, setError, reset } = useForm<SalesValues>({
        resolver: zodResolver(SalesSchema),
        mode: "onBlur",
        defaultValues: defaultValues ?? {
            product: "",
            quantity: 0,
            measurement: "kg",
            total: 0,
            date: "",
            status: "completed",
        }
    })

    const orgId = activeOrganization?.id
    const {data: inventoryItems = [], isLoading: loadingInventoryItems} = useQuery({
        queryKey: ["inventory", orgId],
        queryFn: () => listInventory(role as Roles),
        enabled: !!orgId,
        staleTime: 7 * 60 * 60 & 1000,
    })

    const products = inventoryItems.map((item) => ({
        label: item.name,
        value: item.id,
        measurement: item.measurement,
    }))

    const product = useWatch({ control, name: "product" })
    const quantity = useWatch({ control, name: "quantity"})
    const measurement = useWatch({ control, name: "measurement"})
    const total = useWatch({ control, name: "total"})
    const date = useWatch({ control, name: "date"})
    const status = useWatch({ control, name: "status"})

    const isEmpty = !!(product && quantity && measurement && total && date && status)

    const getProductPrice = useCallback((productId: string) => {
        const product = inventoryItems.find((product) => product.id === productId)
        return product ? product.sellingPrice : 0
    }, [inventoryItems]);

    useEffect(() => {
        if (product && quantity) {
            const productPrice = getProductPrice(product)
            setValue("total", productPrice * quantity)
        }
    }, [getProductPrice, product, quantity, setValue])

    useEffect(() => {
        if (!product) return
        const selected = inventoryItems.find((item) => item.id === product)
        if (selected) setValue("measurement", selected.measurement)
    }, [product, inventoryItems, setValue])


    // A rejected sale is an expected outcome, not a thrown error, so it is
    // reported here rather than by the global mutation error handler.
    const reportFailure = (result: SaleFailure) => {
        const message = failureMessage(result)
        toast.error(message)
        if (result.reason === "insufficient-stock") setError("quantity", { message })
    }

    const queryClient = useQueryClient()
    const {mutate: addSaleMutation, isPending: addingSale} = useMutation({
        mutationKey: ["add-sale", orgId],
        mutationFn: async (values: SalesValues) => addSale(values, role as Roles),
        onMutate: () => {
            const toastId = toast.loading("Adding sale...")
            return { toastId }
        },
        onSuccess: (result, _values, context) => {
            toast.dismiss(context?.toastId)
            if (!result.ok) return reportFailure(result)
            setIsComplete(true);
            onCompleteChange?.(true)
            toast.success("Sale added successfully")
            queryClient.invalidateQueries({ queryKey: ["sales", orgId] })
            queryClient.invalidateQueries({ queryKey: ["inventory", orgId]})
            queryClient.invalidateQueries({ queryKey: ['activities', orgId]})
        },
        onError: (error, _values, context) => {
            toast.dismiss(context?.toastId)
            toast.error(error.message || "Failed to add sale")
        },
    })

    const {mutate: updateSaleMutation, isPending: updatingSale} = useMutation({
        mutationKey: ["updating-sale", orgId],
        mutationFn: async (values: SalesValues) => updateSale(values, role as Roles),
        onMutate: () => {
            const toastId = toast.loading("Updating sale...")
            return { toastId }
        },
        onSuccess: (result, _values, context) => {
            toast.dismiss(context?.toastId)
            if (!result.ok) return reportFailure(result)
            setIsComplete(true);
            onCompleteChange?.(true)
            toast.success("Sale updated successfully")
            queryClient.invalidateQueries({ queryKey: ["sales", orgId] })
            queryClient.invalidateQueries({ queryKey: ["inventory", orgId]})
            queryClient.invalidateQueries({ queryKey: ['activities', orgId]})
        },
        onError: (error, _values, context) => {
            toast.dismiss(context?.toastId)
            toast.error(error.message || "Failed to update sale")
        },
    })

    const onSubmit = (values: SalesValues) => {
        if (mode === "edit") return updateSaleMutation(values)
        addSaleMutation(values)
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
                                    <Controller
                                        name="product"
                                        control={control}
                                        render={({ field, fieldState }) => (
                                            <Field data-invalid={fieldState.invalid}>
                                                <FieldLabel
                                                    htmlFor="product"
                                                    className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                >
                                                    Product Name
                                                </FieldLabel>
                                                <Select
                                                    items={products}
                                                    name="product"
                                                    value={field.value}
                                                    onValueChange={field.onChange}
                                                    disabled={addingSale || updatingSale}
                                                >
                                                    <SelectTrigger
                                                        id="product-trigger"
                                                        aria-invalid={fieldState.invalid}
                                                        className="cursor-pointer w-full p-5 h-13 styled-shape rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                    >
                                                        <SelectValue placeholder="Select product"/>
                                                    </SelectTrigger>
                                                    <SelectContent alignItemWithTrigger={false} className="styled-shape rounded-lg">
                                                        {loadingInventoryItems ? (
                                                            <SelectItem disabled value="loading">Loading...</SelectItem>
                                                        ) : products.length === 0 ? (
                                                            <SelectItem disabled value="none">No products available</SelectItem>
                                                        ) : (
                                                            <SelectGroup>
                                                                {products.map((item) => (
                                                                    <SelectItem key={item.value} value={item.value} className="cursor-pointer">{item.label}</SelectItem>
                                                                ))}
                                                            </SelectGroup>
                                                        )}
                                                    </SelectContent>
                                                </Select>
                                                {fieldState.invalid && (
                                                    <FieldError id="product-error" errors={[fieldState.error]} />
                                                )}
                                            </Field>
                                        )}
                                    />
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
                                                        Quantity sold
                                                    </FieldLabel>
                                                    <Input
                                                        noRing
                                                        {...field}
                                                        type="number"
                                                        value={field.value}
                                                        onChange={(e) => field.onChange(Number(e.target.value))}
                                                        id="quantity"
                                                        className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        placeholder="10"
                                                        disabled={addingSale || updatingSale}
                                                        aria-label="product quantity"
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
                                            name="measurement"
                                            control={control}
                                            render={({ field, fieldState }) => (
                                                <Field data-invalid={fieldState.invalid}>
                                                    <FieldLabel
                                                        htmlFor="measurement"
                                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                    >
                                                        Measurement Type
                                                    </FieldLabel>
                                                    <Input
                                                        readOnly
                                                        noRing
                                                        value={MEASUREMENTS.find(m => m.value === field.value)?.label ?? ""}
                                                        id="measurement"
                                                        className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        placeholder="10"
                                                        disabled={addingSale || updatingSale}
                                                        aria-label="product measurement"
                                                        aria-invalid={fieldState.invalid}
                                                        aria-describedby={fieldState.invalid ? "measurement-error" : undefined}
                                                    />
                                                    {fieldState.invalid && (
                                                        <FieldError id="measurement-error" errors={[fieldState.error]} />
                                                    )}
                                                </Field>
                                            )}
                                        />
                                    </div>
                                    <Controller
                                        name="total"
                                        control={control}
                                        render={({ field, fieldState }) => (
                                            <Field data-invalid={fieldState.invalid}>
                                                <FieldLabel
                                                    htmlFor="total"
                                                    className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                >
                                                    Amount
                                                </FieldLabel>
                                                <Input
                                                    noRing
                                                    readOnly
                                                    {...field}
                                                    value={(field.value as number) ?? ""}
                                                    onChange={(e) => field.onChange(Number(e.target.value))}
                                                    type="number"
                                                    id="total"
                                                    className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                    placeholder="10000"
                                                    disabled={addingSale || updatingSale}
                                                    aria-label="total"
                                                    aria-invalid={fieldState.invalid}
                                                    aria-describedby={fieldState.invalid ? "total-error" : undefined}
                                                />
                                                {fieldState.invalid && (
                                                    <FieldError id="amount-error" errors={[fieldState.error]} />
                                                )}
                                            </Field>
                                        )}
                                    />
                                    <div className="grid grid-cols-2 gap-4">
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
                                                        disabled={addingSale || updatingSale}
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
                                        <Controller
                                            name="status"
                                            control={control}
                                            render={({ field, fieldState }) => (
                                                <Field data-invalid={fieldState.invalid}>
                                                    <FieldLabel
                                                        htmlFor="status"
                                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                    >
                                                        Status
                                                    </FieldLabel>
                                                    <Select
                                                        name="status"
                                                        value={field.value}
                                                        onValueChange={field.onChange}
                                                        disabled={addingSale || updatingSale}
                                                    >
                                                        <SelectTrigger
                                                            id="status-trigger"
                                                            aria-invalid={fieldState.invalid}
                                                            className="cursor-pointer w-full p-5 h-13 styled-shape rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        >
                                                            <SelectValue placeholder="Select status"/>
                                                        </SelectTrigger>
                                                        <SelectContent alignItemWithTrigger={false} className="styled-shape rounded-lg">
                                                            <SelectGroup>
                                                                <SelectItem value="completed" className="cursor-pointer">Completed</SelectItem>
                                                                <SelectItem value="pending" className="cursor-pointer">Pending</SelectItem>
                                                            </SelectGroup>
                                                        </SelectContent>
                                                    </Select>
                                                    {fieldState.invalid && (
                                                        <FieldError id="status-error" errors={[fieldState.error]} />
                                                    )}
                                                </Field>
                                            )}
                                        />
                                    </div>
                                </FieldSet>
                            </FieldGroup>
                            <Field className="flex flex-col items-end gap-3 pt-4">
                                <Button
                                    type="submit"
                                    disabled={addingSale || updatingSale || !isEmpty || !isOnline}
                                    className="w-full styled-shape rounded-lg py-5 mt-6 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] font-bold text-sm transition-colors shadow-md shadow-[#214079]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-95 active:translate-y-0.5 active:shadow-sm"
                                >
                                    {(addingSale || updatingSale) ? <Spinner className="h-5 w-5"/> : mode === "edit" ? "Save changes" : "Add sale"}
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
                        {mode === "edit" ? "Sale updated!" : "Sale added!"}
                    </h2>
                    <p className="text-muted-foreground mb-6">
                        {mode === "edit"
                            ? "The sale details have been updated."
                            : "The sale details have been recorded. You can close this dialog or add another one."}
                    </p>
                    {mode === "add" ? (
                        <Button
                            className="styled-shape rounded-lg bg-ring hover:bg-[#1A3260] text-white text-sm transition-colors shadow-sm active:scale-95 active:translate-y-0.5 active:shadow-sm cursor-pointer"
                            onClick={resetAll}
                        >
                            Add another sale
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
export default SalesForm