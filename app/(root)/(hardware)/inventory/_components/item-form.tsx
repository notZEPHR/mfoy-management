'use client'

import {Controller, useForm} from "react-hook-form";
import z from "zod";
import {AddItemSchema} from "@/lib/form-schemas";
import {zodResolver} from "@hookform/resolvers/zod";
import {Field, FieldError, FieldGroup, FieldLabel, FieldSet} from "@/components/ui/field";
import {Input} from "@/components/ui/input";
import {Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem} from "@/components/ui/select";
import {Button} from "@/components/ui/button";
import {Spinner} from "@/components/ui/spinner";
import {CATEGORIES, SUPPLIERS} from "@/constants/utils";
import {useNetwork} from "@/components/providers/network-provider";

type ItemValues = z.input<typeof AddItemSchema>

interface ItemFormProps {
    mode: "add" | "edit",
    defaultValues?: ItemValues
}

const ItemForm = ({ mode, defaultValues }: ItemFormProps) => {
    const {isOnline} = useNetwork()

    const { control, formState: {isSubmitting, isValid}, handleSubmit } = useForm<ItemValues>({
        resolver: zodResolver(AddItemSchema),
        mode: "onTouched",
        defaultValues: defaultValues ?? {
            name: "",
            category: "",
            units: "",
            buyingPrice: 0,
            sellingPrice: 0,
            supplier: "",
        }
    })

    const suppliers = SUPPLIERS.map((supplier) => (
        { label: supplier.name, value: supplier.id }
    ))

    const onAddItem = (values: ItemValues) => {
        console.log(values)
    }

    return (
        <div className="max-h-[70vh] overflow-y-auto px-1 py-1">
            <form onSubmit={handleSubmit(onAddItem)}>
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
                                        className="w-full p-5 rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                        placeholder="Huaxin Cement"
                                        disabled={isSubmitting}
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
                                            disabled={isSubmitting}
                                        >
                                            <SelectTrigger
                                                id="category-trigger"
                                                aria-invalid={fieldState.invalid}
                                                className="cursor-pointer w-full p-5 h-13 rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                            >
                                                <SelectValue placeholder="Select category"/>
                                            </SelectTrigger>
                                            <SelectContent alignItemWithTrigger={false}>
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
                                            value={(field.value as number) ?? ""}
                                            onChange={(e) => field.onChange(Number(e.target.value))}
                                            id="units"
                                            className="w-full p-5 rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                            placeholder="10"
                                            disabled={isSubmitting}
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
                                            value={(field.value as number) ?? ""}
                                            onChange={(e) => field.onChange(Number(e.target.value))}
                                            type="number"
                                            id="buying-price"
                                            className="w-full p-5 rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                            placeholder="10000"
                                            disabled={isSubmitting}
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
                                            value={field.value as number ?? ""}
                                            onChange={(e) => field.onChange(Number(e.target.value))}
                                            type="number"
                                            id="selling-price"
                                            className="w-full p-5 rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                            placeholder="10000"
                                            disabled={isSubmitting}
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
                            name="supplier"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel
                                        htmlFor="supplier"
                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                    >
                                        Supplier
                                    </FieldLabel>
                                    <Select
                                        items={suppliers}
                                        name="supplier"
                                        value={field.value}
                                        onValueChange={(value) => {
                                            field.onChange(value);
                                        }}
                                        disabled={isSubmitting}
                                    >
                                        <SelectTrigger
                                            id="supplier-trigger"
                                            aria-invalid={fieldState.invalid}
                                            className="cursor-pointer w-full p-5 h-13 rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                        >
                                            <SelectValue placeholder="Select supplier"/>
                                        </SelectTrigger>
                                        <SelectContent alignItemWithTrigger={false}>
                                            <SelectGroup>
                                                {suppliers.map((item) => (
                                                    <SelectItem key={item.value} value={item.value} className="cursor-pointer">
                                                        {item.label}
                                                    </SelectItem>
                                                ))}
                                            </SelectGroup>
                                        </SelectContent>
                                    </Select>
                                    {fieldState.invalid && (
                                        <FieldError
                                            id="supplier-error"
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
                        disabled={isSubmitting || !isValid || !isOnline}
                        data-disabled={isSubmitting}
                        className="w-full py-5 mt-6 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] font-bold text-sm transition-colors shadow-md shadow-[#214079]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-95 active:translate-y-0.5 active:shadow-sm"
                    >
                        {isSubmitting ? <Spinner className="h-5 w-5"/> : mode === "edit" ? "Save changes" : "Add inventory"}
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
export default ItemForm
