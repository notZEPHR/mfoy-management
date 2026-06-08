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

type ItemValues = z.input<typeof AddItemSchema>

interface ItemFormProps {
    mode: "add" | "edit",
    defaultValues?: ItemValues
}

const ItemForm = ({ mode, defaultValues }: ItemFormProps) => {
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

    const categories = CATEGORIES.map((category) => (
        { label: category.name, value: category.id }
    ))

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
                                        className="w-full p-5 rounded-xl border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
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
                                            items={categories}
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
                                                className="cursor-pointer w-full p-5 h-13 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                            >
                                                <SelectValue placeholder="Select category"/>
                                            </SelectTrigger>
                                            <SelectContent alignItemWithTrigger={false}>
                                                <SelectGroup>
                                                    {categories.map((item) => (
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
                                            className="w-full p-5 rounded-xl border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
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
                                            className="w-full p-5 rounded-xl border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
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
                                            className="w-full p-5 rounded-xl border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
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
                                            className="cursor-pointer w-full p-5 h-13 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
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
                <Field>
                    <Button
                        type="submit"
                        disabled={isSubmitting || !isValid}
                        data-disabled={isSubmitting}
                        className="w-full py-3 mt-6 bg-[#C4A84C] hover:bg-[#B89840] text-[#1A1815] font-bold text-sm transition-colors shadow-md shadow-[#C4A84C]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none"
                    >
                        {isSubmitting ? <Spinner className="h-5 w-5"/> : mode === "edit" ? "Save changes" : "Add inventory"}
                    </Button>
                </Field>
            </form>
        </div>
    )
}
export default ItemForm
