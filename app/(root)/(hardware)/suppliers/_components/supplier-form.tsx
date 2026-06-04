'use client'

import {Controller, useForm, useWatch} from "react-hook-form";
import z from "zod";
import {SupplierSchema} from "@/lib/form-schemas";
import {zodResolver} from "@hookform/resolvers/zod";
import {Field, FieldError, FieldGroup, FieldLabel, FieldSet} from "@/components/ui/field";
import {Input} from "@/components/ui/input";
import {Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem} from "@/components/ui/select";
import {Button} from "@/components/ui/button";
import {Spinner} from "@/components/ui/spinner";

type SupplierValues = z.input<typeof SupplierSchema>

interface SupplierFormProps {
    mode: "add" | "edit"
    defaultValues?: SupplierValues
}

const SupplierForm = ({ mode, defaultValues }: SupplierFormProps) => {
    const { control, formState: {isSubmitting}, handleSubmit } = useForm<SupplierValues>({
        resolver: zodResolver(SupplierSchema),
        defaultValues: defaultValues ?? {
            name: "",
            contact: "",
            phone: "",
            email: "",
            region: "",
            country: "",
            status: "active",
        }
    })

    const name = useWatch({ control, name: "name" })
    const region = useWatch({ control, name: "region" })
    const country = useWatch({ control, name: "country" })
    const status = useWatch({ control, name: "status" })

    const isValid = name && region && country && status

    const countries = [
        { label: "Tanzania", value: "TZ" },
        { label: "Kenya", value: "KE" },
        { label: "Uganda", value: "UG" },
    ]

    const onSubmit = (values: SupplierValues) => {
        // values.id will be present when mode === "edit"
        console.log(values)
    }

    return (
        <div className="max-h-[70vh] overflow-y-auto px-1 py-1">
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
                                        className="w-full p-5 rounded-xl border border-border bg-card text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                        placeholder="Huaxin Co Ltd"
                                        disabled={isSubmitting}
                                        aria-label="supplier name"
                                        aria-invalid={fieldState.invalid}
                                        aria-describedby={fieldState.invalid ? "name-error" : undefined}
                                    />
                                    {fieldState.invalid && (
                                        <FieldError id="name-error" errors={[fieldState.error]} />
                                    )}
                                </Field>
                            )}
                        />
                        <Controller
                            name="contact"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel
                                        htmlFor="contact"
                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                    >
                                        Contact person
                                    </FieldLabel>
                                    <Input
                                        noRing
                                        {...field}
                                        type="text"
                                        id="contact"
                                        className="w-full p-5 rounded-xl border border-border bg-card text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                        placeholder="Enter supplier contact name"
                                        disabled={isSubmitting}
                                        aria-label="contact person"
                                        aria-invalid={fieldState.invalid}
                                        aria-describedby={fieldState.invalid ? "contact-error" : undefined}
                                    />
                                    {fieldState.invalid && (
                                        <FieldError id="contact-error" errors={[fieldState.error]} />
                                    )}
                                </Field>
                            )}
                        />
                        <Controller
                            name="email"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel
                                        htmlFor="email"
                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                    >
                                        Email
                                    </FieldLabel>
                                    <Input
                                        noRing
                                        {...field}
                                        type="email"
                                        id="email"
                                        className="w-full p-5 rounded-xl border border-border bg-card text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                        placeholder="Enter supplier email"
                                        disabled={isSubmitting}
                                        aria-label="supplier email"
                                        aria-invalid={fieldState.invalid}
                                        aria-describedby={fieldState.invalid ? "email-error" : undefined}
                                    />
                                    {fieldState.invalid && (
                                        <FieldError id="email-error" errors={[fieldState.error]} />
                                    )}
                                </Field>
                            )}
                        />
                        <div className="grid grid-cols-2 gap-4">
                            <Controller
                                name="phone"
                                control={control}
                                render={({ field, fieldState }) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel
                                            htmlFor="phone"
                                            className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                        >
                                            Phone number
                                        </FieldLabel>
                                        <Input
                                            noRing
                                            {...field}
                                            type="text"
                                            id="phone"
                                            className="w-full p-5 rounded-xl border border-border bg-card text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                            placeholder="0712345678"
                                            disabled={isSubmitting}
                                            aria-label="supplier phone"
                                            aria-invalid={fieldState.invalid}
                                            aria-describedby={fieldState.invalid ? "phone-error" : undefined}
                                        />
                                        {fieldState.invalid && (
                                            <FieldError id="phone-error" errors={[fieldState.error]} />
                                        )}
                                    </Field>
                                )}
                            />
                            <Controller
                                name="region"
                                control={control}
                                render={({ field, fieldState }) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel
                                            htmlFor="region"
                                            className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                        >
                                            Region
                                        </FieldLabel>
                                        <Input
                                            noRing
                                            {...field}
                                            type="text"
                                            id="region"
                                            className="w-full p-5 rounded-xl border border-border bg-card text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                            placeholder="Dar es salaam"
                                            disabled={isSubmitting}
                                            aria-label="supplier region"
                                            aria-invalid={fieldState.invalid}
                                            aria-describedby={fieldState.invalid ? "region-error" : undefined}
                                        />
                                        {fieldState.invalid && (
                                            <FieldError id="region-error" errors={[fieldState.error]} />
                                        )}
                                    </Field>
                                )}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <Controller
                                name="country"
                                control={control}
                                render={({ field, fieldState }) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel
                                            htmlFor="country"
                                            className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                        >
                                            Country
                                        </FieldLabel>
                                        <Select
                                            items={countries}
                                            name="country"
                                            value={field.value}
                                            onValueChange={field.onChange}
                                            disabled={isSubmitting}
                                        >
                                            <SelectTrigger
                                                id="country-trigger"
                                                aria-invalid={fieldState.invalid}
                                                className="cursor-pointer w-full p-5 h-13 rounded-xl border border-border bg-card text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                            >
                                                <SelectValue placeholder="Select country"/>
                                            </SelectTrigger>
                                            <SelectContent alignItemWithTrigger={false}>
                                                <SelectGroup>
                                                    {countries.map((c) => (
                                                        <SelectItem key={c.value} value={c.value} className="cursor-pointer">{c.label}</SelectItem>
                                                    ))}
                                                </SelectGroup>
                                            </SelectContent>
                                        </Select>
                                        {fieldState.invalid && (
                                            <FieldError id="country-error" errors={[fieldState.error]} />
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
                                                className="cursor-pointer w-full p-5 h-13 rounded-xl border border-border bg-card text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                            >
                                                <SelectValue placeholder="Select status"/>
                                            </SelectTrigger>
                                            <SelectContent alignItemWithTrigger={false}>
                                                <SelectGroup>
                                                    <SelectItem value="active" className="cursor-pointer">Active</SelectItem>
                                                    <SelectItem value="inactive" className="cursor-pointer">Inactive</SelectItem>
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
                <Field>
                    <Button
                        type="submit"
                        disabled={isSubmitting || !isValid}
                        className="w-full py-3 mt-6 bg-[#C4A84C] hover:bg-[#B89840] text-[#1A1815] font-bold text-sm transition-colors shadow-md shadow-[#C4A84C]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none"
                    >
                        {isSubmitting ? <Spinner className="h-5 w-5"/> : mode === "edit" ? "Save changes" : "Add supplier"}
                    </Button>
                </Field>
            </form>
        </div>
    )
}
export default SupplierForm