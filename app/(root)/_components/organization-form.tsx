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
import {useNetwork} from "@/components/providers/network-provider";

type OrganizationValues = z.input<typeof OrganizationSchema>

interface OrganizationFormProps {
    onSave?: () => void;
}

const OrganizationForm = ({ onSave }: OrganizationFormProps) => {
    const { organizationCreate, checkSlug } = useAuth()
    const {isOnline} = useNetwork()
    const { control, formState: {isSubmitting, isValid}, handleSubmit } = useForm<OrganizationValues>({
        resolver: zodResolver(OrganizationSchema),
        defaultValues: {
            name: "",
            type: "",
        }
    })


    const onSubmit = async (values: OrganizationValues) => {
        const slugId = toast.loading("Checking if organization name is available...")
        const baseSlug = values.name.toLowerCase().replace(/\s+/g, "-")
        const { data } = await checkSlug({ slug: baseSlug })

        if (data !== null) {
            toast.dismiss(slugId)
            const id = toast.loading("Creating organization...")
            // eslint-disable-next-line react-hooks/purity
            const slug = data?.status ? baseSlug : `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`
            await organizationCreate({
                name: values.name,
                type: values.type,
                slug,
                keepCurrentActiveOrganization: true,
            }, {
                onError: (error) => {
                    toast.dismiss(id)
                    toast.error(error.error.message || "Failed to create organization")
                },
                onSuccess: () => {
                    toast.dismiss(id)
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
                                        className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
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
                                                "flex flex-col items-center justify-center gap-2 p-4 h-auto styled-shape rounded-lg border-2 transition-all cursor-pointer bg-card hover:bg-card",
                                                field.value === value
                                                    ? "border-[#214079] bg-[#214079]/10 hover:bg-[#214079]/10 text-[#214079]"
                                                    : "border-border text-muted-foreground hover:border-[#214079]/40"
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
                <Field className="flex flex-col items-end gap-3 pt-4">
                    <Button
                        type="submit"
                        disabled={isSubmitting || !isValid || !isOnline}
                        className="styled-shape rounded-lg w-full py-5 mt-6 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] font-bold text-sm transition-colors shadow-md shadow-[#214079]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-95 active:translate-y-0.5 active:shadow-sm"
                    >
                        {isSubmitting ? <Spinner className="h-5 w-5"/> : "Create Organization"}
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
export default OrganizationForm