'use client'

import {Controller, useForm, useWatch} from "react-hook-form";
import z from "zod";
import {AddItemSchema} from "@/lib/form-schemas";
import {zodResolver} from "@hookform/resolvers/zod";
import {Field, FieldError, FieldGroup, FieldLabel, FieldSet} from "@/components/ui/field";
import {Input} from "@/components/ui/input";
import {Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem} from "@/components/ui/select";
import {Button} from "@/components/ui/button";
import {Spinner} from "@/components/ui/spinner";
import {CATEGORIES, MEASUREMENTS} from "@/constants/utils";
import {useNetwork} from "@/components/providers/network-provider";
import {generateSku} from "@/lib/utils";
import { useEffect, useState } from "react";
import SuccessAnimation from "@/app/(root)/_components/success-animation";
import {AnimatePresence, MotionDiv} from "@/app/(root)/_components/lazy-motion";
import {listSuppliers} from "@/lib/actions/hardware/suppliers/queries";
import {useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {useOrg} from "@/lib/context/org-context";
import { toast } from "sonner";
import {addInventory, updateInventory} from "@/lib/actions/hardware/inventory/mutations";

type ItemValues = z.input<typeof AddItemSchema>

interface ItemFormProps {
    mode: "add" | "edit",
    defaultValues?: ItemValues
    onCompleteChange?: (complete: boolean) => void
    onClose?: () => void
}

const ItemForm = ({ mode, defaultValues, onCompleteChange, onClose }: ItemFormProps) => {
    const {isOnline} = useNetwork()
    const {activeOrganization} = useOrg()
    const [isComplete, setIsComplete] = useState<boolean>(false)

    const { control, formState: {isValid}, handleSubmit, setValue, reset } = useForm<ItemValues>({
        resolver: zodResolver(AddItemSchema),
        mode: "onTouched",
        defaultValues: defaultValues ?? {
            name: "",
            category: "bulk",
            sku: "",
            units: 0,
            measurement: "kg",
            buyingPrice: 0,
            sellingPrice: 0,
            supplierId: "",
        }
    })

    const name = useWatch({ control, name: "name"})
    const category = useWatch({ control, name: "category"})

    useEffect(() => {
        const sku = generateSku(category, name)
        setValue("sku", sku)
    }, [category, name, setValue]);

    const orgId = activeOrganization?.id
    const {data: supplierList = [], isLoading: loadingSuppliers} = useQuery({
        queryKey: ['suppliers', orgId],
        queryFn: listSuppliers,
        enabled: !!orgId,
        staleTime: 7 * 24 * 60 * 60 * 1000,
    })

    const suppliers = supplierList.map((supplier) => (
        { label: supplier.name, value: supplier.id }
    ))

    const queryClient = useQueryClient()
    const {mutate: addInventoryMutation, isPending: addingInventory} = useMutation({
        mutationKey: ['add-inventory', orgId],
        mutationFn: async (values: ItemValues) => addInventory(values),
        onMutate: () => {
            const toastId = toast.loading("Adding inventory item...")
            return {toastId}
        },
        onSuccess: (_data, _values, context) => {
            onCompleteChange?.(true)
            setIsComplete(true)
            toast.dismiss(context?.toastId)
            toast.success("Inventory item added successfully")
            queryClient.invalidateQueries({queryKey: ['inventory', orgId]})
            queryClient.invalidateQueries({queryKey: ['expenses', orgId]})
        },
        onError: (error, _values, context) => {
            toast.dismiss(context?.toastId)
            toast.error(error.message || "Error adding inventory item")
        },
    })

    const {mutate: updateInventoryMutation, isPending: updatingInventory} = useMutation({
        mutationKey: ['update-inventory', orgId],
        mutationFn: async (values: ItemValues) => updateInventory(values),
        onMutate: () => {
            const toastId = toast.loading("Updating inventory item...")
            return {toastId}
        },
        onSuccess: (_data, _values, context) => {
            onCompleteChange?.(true)
            setIsComplete(true)
            toast.dismiss(context?.toastId)
            toast.success("Inventory item updated successfully")
            queryClient.invalidateQueries({queryKey: ['inventory', orgId]})
        },
        onError: (error, _values, context) => {
            toast.dismiss(context?.toastId)
            toast.error(error.message || "Error updating inventory item")
        },
    })

    const onSubmit = (values: ItemValues) => {
        if (mode === "edit") return updateInventoryMutation(values)
        addInventoryMutation(values)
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
                                        name="name"
                                        control={control}
                                        render={({ field, fieldState }) => (
                                            <Field data-invalid={fieldState.invalid}>
                                                <FieldLabel
                                                    htmlFor="name"
                                                    className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                >
                                                    Name
                                                </FieldLabel>
                                                <Input
                                                    noRing
                                                    {...field}
                                                    type="text"
                                                    id="name"
                                                    className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                    placeholder="e.g. Huaxin Cement"
                                                    disabled={addingInventory || updatingInventory}
                                                    aria-label="item name"
                                                    aria-invalid={fieldState.invalid}
                                                    aria-describedby={
                                                        fieldState.invalid ? "name-error" : undefined
                                                    }
                                                />
                                                {fieldState.invalid && (
                                                    <FieldError
                                                        id="name-error"
                                                        errors={[fieldState.error]}
                                                    />
                                                )}
                                            </Field>
                                        )}
                                    />
                                    <div className="grid grid-cols-2 gap-4">
                                        <Controller
                                            name="category"
                                            control={control}
                                            render={({ field, fieldState }) => (
                                                <Field data-invalid={fieldState.invalid}>
                                                    <FieldLabel
                                                        htmlFor="category"
                                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                    >
                                                        Category
                                                    </FieldLabel>
                                                    <Select
                                                        items={CATEGORIES}
                                                        name="category"
                                                        value={field.value}
                                                        onValueChange={(value) => {
                                                            field.onChange(value);
                                                        }}
                                                        disabled={addingInventory || updatingInventory}
                                                    >
                                                        <SelectTrigger
                                                            id="category-trigger"
                                                            aria-invalid={fieldState.invalid}
                                                            className="cursor-pointer w-full p-5 h-13 styled-shape rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        >
                                                            <SelectValue placeholder="Select category"/>
                                                        </SelectTrigger>
                                                        <SelectContent alignItemWithTrigger={false} className="styled-shape rounded-lg">
                                                            <SelectGroup>
                                                                {CATEGORIES.map((item) => (
                                                                    <SelectItem key={item.value} value={item.value} className="cursor-pointer">
                                                                        {item.label}
                                                                    </SelectItem>
                                                                ))}
                                                            </SelectGroup>
                                                        </SelectContent>
                                                    </Select>
                                                    {fieldState.invalid && (
                                                        <FieldError
                                                            id="category-error"
                                                            errors={[fieldState.error]}
                                                        />
                                                    )}
                                                </Field>
                                            )}
                                        />
                                        <Controller
                                            name="units"
                                            control={control}
                                            render={({ field, fieldState }) => (
                                                <Field data-invalid={fieldState.invalid}>
                                                    <FieldLabel
                                                        htmlFor="units"
                                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                    >
                                                        Units
                                                    </FieldLabel>
                                                    <Input
                                                        noRing
                                                        {...field}
                                                        type="number"
                                                        value={field.value}
                                                        onChange={(e) => field.onChange(Number(e.target.value))}
                                                        id="units"
                                                        className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        placeholder="10"
                                                        disabled={addingInventory || updatingInventory}
                                                        aria-label="item units"
                                                        aria-invalid={fieldState.invalid}
                                                        aria-describedby={
                                                            fieldState.invalid ? "units-error" : undefined
                                                        }
                                                    />
                                                    {fieldState.invalid && (
                                                        <FieldError
                                                            id="units-error"
                                                            errors={[fieldState.error]}
                                                        />
                                                    )}
                                                </Field>
                                            )}
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <Controller
                                            name="measurement"
                                            control={control}
                                            render={({ field, fieldState }) => (
                                                <Field data-invalid={fieldState.invalid}>
                                                    <FieldLabel
                                                        htmlFor="measurement"
                                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                    >
                                                        Measurement
                                                    </FieldLabel>
                                                    <Select
                                                        items={MEASUREMENTS}
                                                        name="measurement"
                                                        value={field.value}
                                                        onValueChange={(value) => {
                                                            field.onChange(value);
                                                        }}
                                                        disabled={addingInventory || updatingInventory}
                                                    >
                                                        <SelectTrigger
                                                            id="measurement-trigger"
                                                            aria-invalid={fieldState.invalid}
                                                            className="cursor-pointer w-full p-5 h-13 styled-shape rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        >
                                                            <SelectValue placeholder="Select measurement"/>
                                                        </SelectTrigger>
                                                        <SelectContent alignItemWithTrigger={false} className="styled-shape rounded-lg">
                                                            <SelectGroup>
                                                                {MEASUREMENTS.map((item) => (
                                                                    <SelectItem key={item.value} value={item.value} className="cursor-pointer">
                                                                        {item.label}
                                                                    </SelectItem>
                                                                ))}
                                                            </SelectGroup>
                                                        </SelectContent>
                                                    </Select>
                                                    {fieldState.invalid && (
                                                        <FieldError
                                                            id="measurement-error"
                                                            errors={[fieldState.error]}
                                                        />
                                                    )}
                                                </Field>
                                            )}
                                        />
                                        <Controller
                                            name="sku"
                                            control={control}
                                            render={({ field, fieldState }) => (
                                                <Field data-invalid={fieldState.invalid}>
                                                    <FieldLabel
                                                        htmlFor="sku"
                                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                    >
                                                        SKU
                                                    </FieldLabel>
                                                    <Input
                                                        readOnly
                                                        noRing
                                                        {...field}
                                                        type="text"
                                                        id="sku"
                                                        className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        placeholder="e.g. BUIL-CEME-24F32FPYP"
                                                        disabled={addingInventory || updatingInventory}
                                                        aria-label="item sku"
                                                        aria-invalid={fieldState.invalid}
                                                        aria-describedby={
                                                            fieldState.invalid ? "sku-error" : undefined
                                                        }
                                                    />
                                                    {fieldState.invalid && (
                                                        <FieldError
                                                            id="sku-error"
                                                            errors={[fieldState.error]}
                                                        />
                                                    )}
                                                </Field>
                                            )}
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <Controller
                                            name="buyingPrice"
                                            control={control}
                                            render={({ field, fieldState }) => (
                                                <Field data-invalid={fieldState.invalid}>
                                                    <FieldLabel
                                                        htmlFor="buying-price"
                                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                    >
                                                        Buying Price Per Unit
                                                    </FieldLabel>
                                                    <Input
                                                        noRing
                                                        {...field}
                                                        value={field.value}
                                                        onChange={(e) => field.onChange(Number(e.target.value))}
                                                        type="number"
                                                        id="buying-price"
                                                        className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        placeholder="10000"
                                                        disabled={addingInventory || updatingInventory}
                                                        aria-label="item buying-price"
                                                        aria-invalid={fieldState.invalid}
                                                        aria-describedby={
                                                            fieldState.invalid ? "buying-price-error" : undefined
                                                        }
                                                    />
                                                    {fieldState.invalid && (
                                                        <FieldError
                                                            id="buying-price-error"
                                                            errors={[fieldState.error]}
                                                        />
                                                    )}
                                                </Field>
                                            )}
                                        />
                                        <Controller
                                            name="sellingPrice"
                                            control={control}
                                            render={({ field, fieldState }) => (
                                                <Field data-invalid={fieldState.invalid}>
                                                    <FieldLabel
                                                        htmlFor="selling-price"
                                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                    >
                                                        Selling Price Per Unit
                                                    </FieldLabel>
                                                    <Input
                                                        noRing
                                                        {...field}
                                                        value={field.value}
                                                        onChange={(e) => field.onChange(Number(e.target.value))}
                                                        type="number"
                                                        id="selling-price"
                                                        className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        placeholder="10000"
                                                        disabled={addingInventory || updatingInventory}
                                                        aria-label="item selling-price"
                                                        aria-invalid={fieldState.invalid}
                                                        aria-describedby={
                                                            fieldState.invalid ? "selling-price-error" : undefined
                                                        }
                                                    />
                                                    {fieldState.invalid && (
                                                        <FieldError
                                                            id="selling-price-error"
                                                            errors={[fieldState.error]}
                                                        />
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
                                                    onValueChange={(value) => {
                                                        field.onChange(value);
                                                    }}
                                                    disabled={addingInventory || updatingInventory}
                                                >
                                                    <SelectTrigger
                                                        id="supplier-id-trigger"
                                                        aria-invalid={fieldState.invalid}
                                                        className="cursor-pointer w-full p-5 h-13 styled-shape rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                    >
                                                        <SelectValue placeholder="Select supplier"/>
                                                    </SelectTrigger>
                                                    <SelectContent alignItemWithTrigger={false} className="styled-shape rounded-lg">
                                                        {loadingSuppliers ? (
                                                            <SelectItem disabled value="loading">Loading...</SelectItem>
                                                        ) : suppliers.length === 0 ? (
                                                            <SelectItem disabled value="none">No supplier available</SelectItem>
                                                        ) : (
                                                            <SelectGroup>
                                                                {suppliers.map((item) => (
                                                                    <SelectItem key={item.value} value={item.value} className="cursor-pointer">
                                                                        {item.label}
                                                                    </SelectItem>
                                                                ))}
                                                            </SelectGroup>
                                                        )}
                                                    </SelectContent>
                                                </Select>
                                                {fieldState.invalid && (
                                                    <FieldError
                                                        id="supplier-id-error"
                                                        errors={[fieldState.error]}
                                                    />
                                                )}
                                            </Field>
                                        )}
                                    />
                                </FieldSet>
                            </FieldGroup>
                            <Field className="flex flex-col items-end gap-3 pt-4">
                                <Button
                                    type="submit"
                                    disabled={addingInventory || updatingInventory || !isValid || !isOnline}
                                    data-disabled={addingInventory || updatingInventory}
                                    className="w-full py-5 mt-6 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] font-bold text-sm transition-colors shadow-md shadow-[#214079]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-95 active:translate-y-0.5 active:shadow-sm"
                                >
                                    {(addingInventory || updatingInventory) ? <Spinner className="h-5 w-5"/> : mode === "edit" ? "Save changes" : "Add inventory"}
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
                        {mode === "edit" ? "Inventory updated!" : "Inventory added!"}
                    </h2>
                    <p className="text-muted-foreground mb-6">
                        {mode === "edit"
                            ? "The inventory item details have been updated."
                            : "The inventory item details have been recorded. You can close this dialog or add another one."}
                    </p>
                    {mode === "add" ? (
                        <Button
                            className="styled-shape rounded-lg bg-ring hover:bg-[#1A3260] text-white text-sm transition-colors shadow-sm active:scale-95 active:translate-y-0.5 active:shadow-sm cursor-pointer"
                            onClick={resetAll}
                        >
                            Add Another item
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
export default ItemForm
