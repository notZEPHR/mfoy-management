'use client'

import {Controller, useForm} from "react-hook-form";
import z from "zod";
import {MaintenanceSchema} from "@/lib/form-schemas";
import {zodResolver} from "@hookform/resolvers/zod";
import {Field, FieldError, FieldGroup, FieldLabel, FieldSet} from "@/components/ui/field";
import {Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem} from "@/components/ui/select";
import {Button} from "@/components/ui/button";
import {Spinner} from "@/components/ui/spinner";
import {MAINTENANCE_TYPES} from "@/constants/utils";
import {Textarea} from "@/components/ui/textarea";

type MaintenanceValues = z.input<typeof MaintenanceSchema>

interface MaintenanceFormProps {
   onSubmit: (values: MaintenanceValues) => void
}

const MaintenanceForm = ({ onSubmit }: MaintenanceFormProps) => {
    const { control, formState: {isSubmitting, isValid}, handleSubmit } = useForm<MaintenanceValues>({
        resolver: zodResolver(MaintenanceSchema),
        mode: "onTouched",
        defaultValues: {
            type: "",
            note: ""
        }
    })

    return (
        <div className="max-h-[70vh] overflow-y-auto px-1 py-1">
            <form onSubmit={handleSubmit(onSubmit)}>
                <FieldGroup>
                    <FieldSet>
                        <Controller
                            name="type"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel
                                        htmlFor="type"
                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                    >
                                        Maintenance type
                                    </FieldLabel>
                                    <Select
                                        items={MAINTENANCE_TYPES}
                                        name="type"
                                        value={field.value}
                                        onValueChange={field.onChange}
                                        disabled={isSubmitting}
                                    >
                                        <SelectTrigger
                                            id="type-trigger"
                                            aria-invalid={fieldState.invalid}
                                            className="cursor-pointer w-full p-5 h-13 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                        >
                                            <SelectValue placeholder="Select type"/>
                                        </SelectTrigger>
                                        <SelectContent alignItemWithTrigger={false}>
                                            <SelectGroup>
                                                {MAINTENANCE_TYPES.map((t) => (
                                                    <SelectItem key={t.value} value={t.value} className="cursor-pointer">{t.label}</SelectItem>
                                                ))}
                                            </SelectGroup>
                                        </SelectContent>
                                    </Select>
                                    {fieldState.invalid && (
                                        <FieldError id="type-error" errors={[fieldState.error]} />
                                    )}
                                </Field>
                            )}
                        />
                        <Controller
                            name="note"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel
                                        htmlFor="note"
                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                    >
                                        note <span className="italic text-muted-foreground/90 font-medium lowercase">(Optional)</span>
                                    </FieldLabel>
                                    <Textarea
                                        value={field.value ?? ""}
                                        onChange={field.onChange}
                                        placeholder="Describe the maintenance required"
                                        className="min-h-30 border-border bg-background"
                                        aria-label="note"
                                        aria-invalid={fieldState.invalid}
                                        aria-describedby={
                                            fieldState.invalid ? "note-error" : undefined
                                        }
                                    />
                                    {fieldState.invalid && (
                                        <FieldError id="note-error" errors={[fieldState.error]} />
                                    )}
                                </Field>
                            )}
                        />
                    </FieldSet>
                </FieldGroup>
                <div className="bg-[#C4A84C]/8 border border-amber-500/15 rounded-xl p-3 mt-5">
                    <p className="text-xs text-[#C4A84C] font-semibold">Room will be marked as under maintenance</p>
                    <p className="text-[10px] text-[#C4A84C] mt-0.5">Room becomes unavailable for new bookings until resolved</p>
                </div>
                <Field>
                    <Button
                        type="submit"
                        disabled={isSubmitting || !isValid}
                        className="w-full py-3 mt-6 bg-[#C4A84C] hover:bg-[#B89840] text-[#1A1815] font-bold text-sm transition-colors shadow-md shadow-[#C4A84C]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none"
                    >
                        {isSubmitting ? <Spinner className="h-5 w-5"/> : "Log Maintenance"}
                    </Button>
                </Field>
            </form>
        </div>
    )
}
export default MaintenanceForm