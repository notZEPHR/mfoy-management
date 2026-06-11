'use client'

import {Controller, useForm} from "react-hook-form";
import z from "zod";
import {OrganizationSchema} from "@/lib/form-schemas";
import {zodResolver} from "@hookform/resolvers/zod";
import {Field, FieldError, FieldGroup, FieldLabel, FieldSet} from "@/components/ui/field";
import {Input} from "@/components/ui/input";
import {Button} from "@/components/ui/button";
import {Spinner} from "@/components/ui/spinner";
import {cn} from "@/lib/utils";
import { Building, Wrench } from "lucide-react";
import {useAuth} from "@/lib/context/auth-context";
import { toast } from "sonner";

type OrganizationValues = z.input<typeof OrganizationSchema>

interface OrganizationFormProps {
    onSave?: () => void;
}

const OrganizationForm = ({ onSave }: OrganizationFormProps) => {
    const { organizationCreate, checkSlug } = useAuth()
    const { control, formState: {isSubmitting, isValid}, handleSubmit } = useForm<OrganizationValues>({
        resolver: zodResolver(OrganizationSchema),
        defaultValues: {
            name: "",
            type: "",
        }
    })


    const onSubmit = async (values: OrganizationValues) => {
        const baseSlug = values.name.toLowerCase().replace(/\s+/g, "-")
        const { data } = await checkSlug({ slug: baseSlug })

        if (data !== null) {
            // eslint-disable-next-line react-hooks/purity
            const slug = data?.status ? baseSlug : `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`
            await organizationCreate({
                name: values.name,
                type: values.type,
                slug,
            }, {
                onError: (error) => {
                    toast.error(error.error.message || "Failed to create organization")
                },
                onSuccess: () => {
                    toast.success("Organization created successfully!")
                    onSave?.()
                }
            })
        } else {
            toast.error("Failed to set up organization. Please try again later.")
        }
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
                                        Organization Name
                                    </FieldLabel>
                                    <Input
                                        noRing
                                        {...field}
                                        type="text"
                                        id="name"
                                        className="w-full p-5 rounded-xl border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                        placeholder="e.g. Blue Ridge Hardware"
                                        disabled={isSubmitting}
                                        aria-label="organization name"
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
                            name="type"
                            control={control}
                            render={({ field }) => (
                                <div className="grid grid-cols-2 gap-3">
                                    {[
                                        { value: "hardware", label: "Hardware Store", icon: Wrench },
                                        { value: "lodge", label: "Lodge / Hotel", icon: Building },
                                    ].map(({ value, label, icon: Icon }) => (
                                        <Button
                                            key={value}
                                            type="button"
                                            onClick={() => field.onChange(value)}
                                            className={cn(
                                                "flex flex-col items-center justify-center gap-2 p-4 h-auto rounded-xl border-2 transition-all cursor-pointer bg-card hover:bg-card",
                                                field.value === value
                                                    ? "border-[#C4A84C] bg-[#C4A84C]/10 hover:bg-[#C4A84C]/10 text-[#C4A84C]"
                                                    : "border-border text-muted-foreground hover:border-[#C4A84C]/40"
                                            )}
                                        >
                                            <Icon size={20} />
                                            <span className="text-sm font-medium">{label}</span>
                                        </Button>
                                    ))}
                                </div>
                            )}
                        />
                    </FieldSet>
                </FieldGroup>
                <Field>
                    <Button
                        type="submit"
                        disabled={isSubmitting || !isValid}
                        className="w-full py-3 mt-6 bg-[#C4A84C] hover:bg-[#B89840] text-[#1A1815] font-bold text-sm transition-colors shadow-md shadow-[#C4A84C]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none"
                    >
                        {isSubmitting ? <Spinner className="h-5 w-5"/> : "Create Organization"}
                    </Button>
                </Field>
            </form>
        </div>
    )
}
export default OrganizationForm