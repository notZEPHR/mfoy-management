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
import { useEffect, useState } from "react";
import SuccessAnimation from "@/app/(root)/_components/success-animation";
import {AnimatePresence, MotionDiv} from "@/app/(root)/_components/lazy-motion";
import {useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {useOrg} from "@/lib/context/org-context";
import { toast } from "sonner";
import {addInventory, updateInventory} from "@/lib/actions/hardware/inventory/mutations";
import { useMemo } from "react";
import { listProductTypes } from "@/lib/actions/hardware/product-types/queries";
import { generateSku } from "@/lib/utils";
import type { AttributeDef } from "@/drizzle/schema/product-type-schema";
import {Roles} from "@/types/utils";
import {listSuppliers} from "@/lib/actions/hardware/suppliers/queries";

type ItemValues = z.input<typeof AddItemSchema>

interface ItemFormProps {
    mode: "add" | "edit",
    defaultValues?: ItemValues
    onCompleteChange?: (complete: boolean) => void
    onClose?: () => void
}

const InventoryItemForm = ({ mode, defaultValues, onCompleteChange, onClose }: ItemFormProps) => {
    const {isOnline} = useNetwork()
    const {activeOrganization, role} = useOrg()
    const [isComplete, setIsComplete] = useState<boolean>(false)

    const orgId = activeOrganization?.id

    const { control, handleSubmit, setValue, setError, clearErrors, reset } = useForm<ItemValues>({
        resolver: zodResolver(AddItemSchema),
        mode: "onBlur",
        defaultValues: defaultValues ?? {
            name: "",
            category: "bulk",
            sku: "",
            typeId: "",
            attributes: {},
            units: 0,
            measurement: "kg",
            buyingPrice: 0,
            sellingPrice: 0,
            supplierId: "",
        }
    })

    const { data: types = [], isLoading: loadingTypes } = useQuery({
        queryKey: ["product-types", orgId],
        queryFn: () => listProductTypes(role as Roles),
        enabled: !!orgId,
        staleTime: 5 * 60 * 1000,
    });

    const typeId = useWatch({ control, name: "typeId" });
    const attributesRaw = useWatch({ control, name: "attributes" });
    const attributes = useMemo(() => attributesRaw ?? {}, [attributesRaw]);
    const name = useWatch({ control, name: "name" });
    const category = useWatch({ control, name: "category" });
    const units = useWatch({ control, name: "units" });
    const measurement = useWatch({ control, name: "measurement" });
    const sku = useWatch({ control, name: "sku" });
    const buyingPrice = useWatch({ control, name: "buyingPrice" });
    const sellingPrice = useWatch({ control, name: "sellingPrice" });
    const supplierId = useWatch({ control, name: "supplierId" });

    const isEmpty = !!(typeId && attributesRaw && name && category && units && measurement && sku && buyingPrice && sellingPrice && supplierId)

    const selectedType = useMemo(
        () => types.find((t) => t.id === typeId),
        [types, typeId],
    );
    const defs: AttributeDef[] = useMemo(() => selectedType?.attributes ?? [], [selectedType]);

    const onTypeChange = (value: string) => {
        const t = types.find((x) => x.id === value);
        setValue("typeId", value, { shouldValidate: true });
        if (t) {
            setValue("category", t.category, { shouldValidate: true });
            const nextKeys = new Set(t.attributes.map((a) => a.key));
            const pruned: Record<string, string> = {};
            for (const [k, v] of Object.entries(attributes)) {
                if (nextKeys.has(k)) pruned[k] = v;
            }
            setValue("attributes", pruned, { shouldValidate: true });
        }
    };

    useEffect(() => {
        if (!selectedType) return;
        const sku = generateSku(selectedType.category, name ?? "", defs, attributes);
        setValue("sku", sku);
    }, [selectedType, name, attributes, defs, setValue]);

    // Every attribute of the selected type must exist in the form value as a
    // string. An untouched attribute, or one an older item never stored, would
    // otherwise be undefined — which the record schema rejects with a raw
    // "expected string, received undefined" before the friendly per-field check
    // below can run. Only missing keys are filled, so stored values are kept.
    useEffect(() => {
        if (defs.length === 0) return;
        const missing = defs.filter((def) => attributes[def.key] === undefined);
        if (missing.length === 0) return;
        const filled = { ...attributes };
        for (const def of missing) filled[def.key] = "";
        setValue("attributes", filled);
    }, [defs, attributes, setValue]);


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
    const {mutate: addInventoryMutation, isPending: addingInventory} = useMutation({
        mutationKey: ['add-inventory', orgId],
        mutationFn: async (values: ItemValues) => addInventory(values, role as Roles),
        onMutate: () => {
            const toastId = toast.loading("Adding inventory item...")
            return {toastId}
        },
        onSuccess: (_data, _values, context) => {
            toast.dismiss(context?.toastId)
            setIsComplete(true)
            onCompleteChange?.(true)
            toast.success("Inventory item added successfully")
            queryClient.invalidateQueries({queryKey: ['inventory', orgId]})
            queryClient.invalidateQueries({queryKey: ['expenses', orgId]})
            queryClient.invalidateQueries({queryKey: ["product-types", orgId]})
            queryClient.invalidateQueries({queryKey: ['activities', orgId]})
        },
        onError: (error, _values, context) => {
            toast.dismiss(context?.toastId)
            toast.error(error.message || "Failed to add inventory item")
        },
    })

    const {mutate: updateInventoryMutation, isPending: updatingInventory} = useMutation({
        mutationKey: ['update-inventory', orgId],
        mutationFn: async (values: ItemValues) => updateInventory(values, role as Roles),
        onMutate: () => {
            const toastId = toast.loading("Updating inventory item...")
            return {toastId}
        },
        onSuccess: (_data, _values, context) => {
            toast.dismiss(context?.toastId)
            setIsComplete(true)
            onCompleteChange?.(true)
            toast.success("Inventory item updated successfully")
            queryClient.invalidateQueries({queryKey: ['inventory', orgId]})
            queryClient.invalidateQueries({queryKey: ["product-types", orgId]})
            queryClient.invalidateQueries({queryKey: ['activities', orgId]})
        },
        onError: (error, _values, context) => {
            toast.dismiss(context?.toastId)
            toast.error(error.message || "Failed to update inventory item")
        },
    })

    const onSubmit = (values: ItemValues) => {
        // The selected type's attributes are required, but which attributes exist
        // depends on the type, so the static schema cannot enforce them. Check them
        // here and surface an error on each empty one rather than submitting.
        const attrs = values.attributes ?? {}
        const missing = defs.filter((def) => !String(attrs[def.key] ?? "").trim())
        if (missing.length > 0) {
            missing.forEach((def) =>
                setError(`attributes.${def.key}` as const, { type: "required", message: `${def.label} is required` }),
            )
            return
        }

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
                                    <Controller
                                        name="typeId"
                                        control={control}
                                        render={({ field, fieldState }) => (
                                            <Field data-invalid={fieldState.invalid}>
                                                <FieldLabel className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider">Type</FieldLabel>
                                                <Select
                                                    items={types.map((t) => ({ label: t.name, value: t.id }))}
                                                    value={field.value}
                                                    onValueChange={(value) => onTypeChange(value as string)}
                                                    disabled={addingInventory || updatingInventory}
                                                >
                                                    <SelectTrigger className="cursor-pointer w-full p-5 h-13 styled-shape rounded-lg border border-border bg-background text-sm">
                                                        <SelectValue placeholder="Select product type" />
                                                    </SelectTrigger>
                                                    <SelectContent alignItemWithTrigger={false} className="styled-shape rounded-lg">
                                                        {loadingTypes ? (
                                                            <SelectItem disabled value="loading">Loading…</SelectItem>
                                                        ) : types.length === 0 ? (
                                                            <SelectItem disabled value="none">No types yet — add some in Inventory types</SelectItem>
                                                        ) : (
                                                            <SelectGroup>
                                                                {types.map((t) => (
                                                                    <SelectItem key={t.id} value={t.id} className="cursor-pointer capitalize">{t.name}</SelectItem>
                                                                ))}
                                                            </SelectGroup>
                                                        )}
                                                    </SelectContent>
                                                </Select>
                                                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                            </Field>
                                        )}
                                    />
                                    <div className="grid grid-cols-2 gap-4">
                                        <Controller
                                            name="category"
                                            control={control}
                                            render={({ field }) => (
                                                <Field>
                                                    <FieldLabel className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider">Category</FieldLabel>
                                                    <Select items={CATEGORIES} value={field.value} onValueChange={field.onChange} disabled>
                                                        <SelectTrigger disabled className="w-full p-5 h-13 styled-shape rounded-lg border border-border bg-muted/40 text-sm cursor-not-allowed">
                                                            <SelectValue placeholder="Auto-filled from type" />
                                                        </SelectTrigger>
                                                        <SelectContent alignItemWithTrigger={false} className="styled-shape rounded-lg">
                                                            <SelectGroup>
                                                                {CATEGORIES.map((c) => (
                                                                    <SelectItem key={c.value} value={c.value} className="cursor-pointer">{c.label}</SelectItem>
                                                                ))}
                                                            </SelectGroup>
                                                        </SelectContent>
                                                    </Select>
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
                                                        placeholder="e.g. 10"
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
                                    {selectedType && defs.length > 0 && (
                                        <div className="grid grid-cols-2 gap-4">
                                            {defs.map((def) => (
                                                <Controller
                                                    key={def.key}
                                                    name={`attributes.${def.key}` as const}
                                                    control={control}
                                                    render={({ field, fieldState }) => (
                                                        <Field data-invalid={fieldState.invalid}>
                                                            <FieldLabel className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider">{def.label}</FieldLabel>
                                                            {def.kind === "select" ? (
                                                                <Select
                                                                    items={(def.options ?? []).map((o) => ({ label: o, value: o }))}
                                                                    value={field.value ?? ""}
                                                                    onValueChange={(value) => {
                                                                        field.onChange(value)
                                                                        clearErrors(`attributes.${def.key}` as const)
                                                                    }}
                                                                    disabled={addingInventory || updatingInventory}
                                                                >
                                                                    <SelectTrigger aria-invalid={fieldState.invalid} className="cursor-pointer w-full p-5 h-13 styled-shape rounded-lg border border-border bg-background text-sm">
                                                                        <SelectValue placeholder={`Select ${def.label.toLowerCase()}`} />
                                                                    </SelectTrigger>
                                                                    <SelectContent alignItemWithTrigger={false} className="styled-shape rounded-lg">
                                                                        <SelectGroup>
                                                                            {(def.options ?? []).map((o) => (
                                                                                <SelectItem key={o} value={o} className="cursor-pointer">{o}</SelectItem>
                                                                            ))}
                                                                        </SelectGroup>
                                                                    </SelectContent>
                                                                </Select>
                                                            ) : (
                                                                <Input
                                                                    noRing
                                                                    value={field.value ?? ""}
                                                                    onChange={(e) => {
                                                                        field.onChange(e.target.value)
                                                                        clearErrors(`attributes.${def.key}` as const)
                                                                    }}
                                                                    placeholder={def.label}
                                                                    className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-sm"
                                                                    disabled={addingInventory || updatingInventory}
                                                                    aria-label={def.label}
                                                                    aria-invalid={fieldState.invalid}
                                                                />
                                                            )}
                                                            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                                        </Field>
                                                    )}
                                                />
                                            ))}
                                        </div>
                                    )}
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
                                    disabled={addingInventory || updatingInventory || !isEmpty || !isOnline}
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
export default InventoryItemForm
