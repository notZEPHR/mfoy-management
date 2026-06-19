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
import {INVENTORY_ITEMS} from "@/constants/utils";
import { useEffect } from "react";
import {useNetwork} from "@/components/providers/network-provider";

type SalesValues = z.input<typeof SalesSchema>

interface SalesFormProps {
    mode: "add" | "edit"
    defaultValues?: SalesValues
}

const SalesForm = ({ mode, defaultValues }: SalesFormProps) => {
    const {isOnline} = useNetwork()

    const { control, formState: {isSubmitting, isValid}, handleSubmit, setValue } = useForm<SalesValues>({
        resolver: zodResolver(SalesSchema),
        mode: "onTouched",
        defaultValues: defaultValues ?? {
            product: "",
            quantity: "",
            measurement: "",
            total: 0,
            date: "",
            status: "completed",
        }
    })

    const products = INVENTORY_ITEMS.map((item) => ({
        label: item.name,
        value: item.id,
    }))

    const product = useWatch({ control, name: "product" })
    const quantity = useWatch({ control, name: "quantity"}) as number

    const getProductPrice = (productId: string) => {
        const product = INVENTORY_ITEMS.find((product) => product.id === productId)
        console.log("The Product is:", product)
        console.log("The Product ID is:", productId)
        return product ? product.sellingPrice : 0
    }
    useEffect(() => {
        if (product && quantity) {
            const productPrice = Number(getProductPrice(product))
            setValue("total", productPrice * quantity)
        }
    }, [product, quantity, setValue])

    const measurements = [
        { label: "Kilograms", value: "kg" },
        { label: "Pieces", value: "pc" },
        { label: "Bags", value: "bgs" },
        { label: "Mitres", value: "m" },
        { label: "Litres", value: "lt" },
    ]

    const onSubmit = (values: SalesValues) => {
        console.log(values)
    }

    return (
        <div className="max-h-[70vh] overflow-y-auto px-1 py-1">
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
                                        disabled={isSubmitting}
                                    >
                                        <SelectTrigger
                                            id="product-trigger"
                                            aria-invalid={fieldState.invalid}
                                            className="cursor-pointer w-full p-5 h-13 rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                        >
                                            <SelectValue placeholder="Select product"/>
                                        </SelectTrigger>
                                        <SelectContent alignItemWithTrigger={false}>
                                            <SelectGroup>
                                                {products.map((item) => (
                                                    <SelectItem key={item.value} value={item.value} className="cursor-pointer">{item.label}</SelectItem>
                                                ))}
                                            </SelectGroup>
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
                                            value={(field.value as number) ?? ""}
                                            onChange={(e) => field.onChange(Number(e.target.value))}
                                            id="quantity"
                                            className="w-full p-5 rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                            placeholder="10"
                                            disabled={isSubmitting}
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
                                        <Select
                                            items={measurements}
                                            name="measurement"
                                            value={field.value}
                                            onValueChange={field.onChange}
                                            disabled={isSubmitting}
                                        >
                                            <SelectTrigger
                                                id="measurement-trigger"
                                                aria-invalid={fieldState.invalid}
                                                className="cursor-pointer w-full p-5 h-13 rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                            >
                                                <SelectValue placeholder="Select measurement"/>
                                            </SelectTrigger>
                                            <SelectContent alignItemWithTrigger={false}>
                                                <SelectGroup>
                                                    {measurements.map((m) => (
                                                        <SelectItem key={m.value} value={m.value} className="cursor-pointer">{m.label}</SelectItem>
                                                    ))}
                                                </SelectGroup>
                                            </SelectContent>
                                        </Select>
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
                                        className="w-full p-5 rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                        placeholder="10000"
                                        disabled={isSubmitting}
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
                                            className="w-full p-5 rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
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
                                            disabled={isSubmitting}
                                        >
                                            <SelectTrigger
                                                id="status-trigger"
                                                aria-invalid={fieldState.invalid}
                                                className="cursor-pointer w-full p-5 h-13 rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                            >
                                                <SelectValue placeholder="Select status"/>
                                            </SelectTrigger>
                                            <SelectContent alignItemWithTrigger={false}>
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
                        disabled={isSubmitting || !isValid || !isOnline}
                        className="w-full py-5 mt-6 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] font-bold text-sm transition-colors shadow-md shadow-[#214079]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-95 active:translate-y-0.5 active:shadow-sm"
                    >
                        {isSubmitting ? <Spinner className="h-5 w-5"/> : mode === "edit" ? "Save changes" : "Add sale"}
                    </Button>
                    {!isOnline && (
                        <p className="text-xs text-yellow-600 font-medium">
                            You must be online to perform this action
                        </p>
                    )}
                </Field>
            </form>
        </div>
    )
}
export default SalesForm