import {Field, FieldError, FieldGroup, FieldSet} from "@/components/ui/field";
import {Controller, useForm} from "react-hook-form";
import {Input} from "@/components/ui/input";
import {Button} from "@/components/ui/button";
import {Spinner} from "@/components/ui/spinner";
import {GeneralSettingsSchema} from "@/lib/form-schemas";
import {zodResolver} from "@hookform/resolvers/zod";
import z from "zod";

type Values = z.input<typeof GeneralSettingsSchema>

const GeneralSettingForm = () => {
    const { control, formState: {isSubmitting, isValid}, handleSubmit } = useForm<Values>({
        resolver: zodResolver(GeneralSettingsSchema),
        mode: "onTouched",
        defaultValues: { name: "" }
    })

    const onSubmit = (values: Values) => {
        // values.id will be present when mode === "edit"
        console.log(values)
    }

    return (
        <form onSubmit={handleSubmit(onSubmit)}>
            <div className="bg-card border border-border rounded-xl p-6">
                <h3 className="text-sm font-bold text-foreground mb-1">Organization Details</h3>
                <p className="text-xs text-muted-foreground mb-4">Change organization name.</p>
                <div className="space-y-4">
                    <FieldGroup>
                        <FieldSet>
                            <Controller
                                name="name"
                                control={control}
                                render={({ field, fieldState }) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <Input
                                            noRing
                                            {...field}
                                            type="text"
                                            id="name"
                                            className="w-full p-5 rounded-xl border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                            placeholder="Hilton Lodge"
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
                        </FieldSet>
                    </FieldGroup>
                    <Field>
                        <Button
                            type="submit"
                            disabled={isSubmitting || !isValid}
                            className="w-full py-3 bg-[#C4A84C] hover:bg-[#B89840] text-[#1A1815] font-bold text-sm transition-colors shadow-md shadow-[#C4A84C]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none"
                        >
                            {isSubmitting ? <Spinner className="h-5 w-5"/> : "Save changes"}
                        </Button>
                    </Field>
                </div>
            </div>
        </form>
    )
}
export default GeneralSettingForm
