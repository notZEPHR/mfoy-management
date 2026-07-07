import {Field, FieldError, FieldGroup, FieldSet} from "@/components/ui/field";
import {Controller, useForm, useWatch} from "react-hook-form";
import {Input} from "@/components/ui/input";
import {Button} from "@/components/ui/button";
import {Spinner} from "@/components/ui/spinner";
import {GeneralSettingsSchema} from "@/lib/form-schemas";
import {zodResolver} from "@hookform/resolvers/zod";
import z from "zod";
import { useEffect } from "react";
import {useNetwork} from "@/components/providers/network-provider";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import {updateOrganization} from "@/lib/actions/organization/mutations";
import {Roles} from "@/types/utils";
import {useOrg} from "@/lib/context/org-context";

type Values = z.input<typeof GeneralSettingsSchema>

interface GeneralSettingFormProps {
    defaultValues?: Values
}

const GeneralSettingForm = ({ defaultValues }: GeneralSettingFormProps) => {
    const {isOnline} = useNetwork()
    const {role} = useOrg()

    const { control, formState: {isValid}, handleSubmit, reset } = useForm<Values>({
        resolver: zodResolver(GeneralSettingsSchema),
        mode: "onBlur",
        defaultValues: defaultValues ?? { name: "" }
    })

    useEffect(() => {
        reset(defaultValues)
    }, [defaultValues, reset])

    const name = useWatch({ control, name: "name" })
    const isSame = defaultValues?.name === name

    const {mutate, isPending} = useMutation({
        mutationKey: ["update-organization-details"],
        mutationFn: ({ name }: Values)=> updateOrganization(name, role as Roles),
        onMutate: () => {
            const toastId = toast.loading("Updating organization details...")
            return { toastId }
        },
        onSuccess: (_data, _values, context) => {
            toast.dismiss(context?.toastId)
            toast.success("Organization details updated successfully!")
        },
        onError: (error, _values, context) => {
            toast.dismiss(context?.toastId)
            toast.error(error.message || "Failed to update organization details. Please try again later.")
        },
    })

    const onSubmit = async (values: Values) => {
        mutate(values)
    }

    return (
        <form onSubmit={handleSubmit(onSubmit)}>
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
                                        className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                        placeholder="e.g. Hilton Lodge"
                                        disabled={isPending}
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
                    </FieldSet>
                </FieldGroup>
                <Field className="flex flex-col items-end gap-3 pt-4">
                    <Button
                        type="submit"
                        disabled={isPending || !isValid || isSame || !isOnline}
                        className="styled-shape rounded-lg w-full py-5 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] font-bold text-sm transition-colors shadow-md shadow-[#214079]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-95 active:translate-y-0.5 active:shadow-sm"
                    >
                        {isPending ? <Spinner className="h-5 w-5"/> : "Save changes"}
                    </Button>
                    {!isOnline && (
                        <p className="text-xs text-yellow-600 font-medium">
                            You must be online to perform this action
                        </p>
                    )}
                </Field>
            </div>
        </form>
    )
}
export default GeneralSettingForm
