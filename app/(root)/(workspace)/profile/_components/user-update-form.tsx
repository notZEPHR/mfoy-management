'use client'

import {Controller, useForm, useWatch} from "react-hook-form";
import z from "zod";
import {UpdateUserSchema} from "@/lib/form-schemas";
import {zodResolver} from "@hookform/resolvers/zod";
import {Field, FieldError, FieldGroup, FieldLabel, FieldSet} from "@/components/ui/field";
import {Input} from "@/components/ui/input";
import {Button} from "@/components/ui/button";
import {Spinner} from "@/components/ui/spinner";
import { useEffect } from "react";
import {updateUserData} from "@/lib/actions/user-actions";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import AvatarUploader from "@/app/(root)/(workspace)/profile/_components/avatar-uploader";

type UserUpdateValues = z.input<typeof UpdateUserSchema>

interface UserUpdateFormProps {
    defaultValues: UserUpdateValues
    isLoading?: boolean
}

const UserUpdateForm = ({ defaultValues, isLoading }: UserUpdateFormProps) => {
    const { control, formState: {isValid}, handleSubmit, reset } = useForm<UserUpdateValues>({
        resolver: zodResolver(UpdateUserSchema),
        defaultValues
    })

    const name = useWatch({ control, name: "name" })
    const email = useWatch({ control, name: "email" })
    const phone = useWatch({ control, name: "phone" })
    const image = useWatch({ control, name: "image" })

    const isSame = defaultValues.name === name && defaultValues.email === email && defaultValues.phone === phone && defaultValues.image === image

    useEffect(() => {
        reset(defaultValues)
    }, [defaultValues, reset])

    const {mutate, isPending} = useMutation({
        mutationKey: ["update-user"],
        mutationFn: (values: UserUpdateValues) => updateUserData({ data: values, currentEmail: defaultValues.email}),
        onSuccess: ({ emailChanged }) => {
            toast.success(emailChanged
                ? "Profile updated. Check your email for a verification link."
                : "Profile updated successfully"
            )
        },
        onError: (error) => {
            toast.error(error.message || "Failed to update profile. Please try again later.")
        }
    })

    const onSubmit = (values: UserUpdateValues) => {
        mutate(values)
    }

    return (
        <div className="max-h-[70vh] overflow-y-auto px-1 py-1">
            <form onSubmit={handleSubmit(onSubmit)}>
                <FieldGroup>
                    <FieldSet>
                        <Controller
                            name="image"
                            control={control}
                            render={({ field, fieldState }) => (
                                <AvatarUploader
                                    value={field.value}
                                    onChange={field.onChange}
                                    name={defaultValues.name ?? ""}
                                    email={defaultValues.email ?? ""}
                                    disabled={isPending}
                                    loading={isLoading}
                                    invalid={fieldState.invalid}
                                    error={fieldState.error?.message}
                                />
                            )}
                        />
                        <Controller
                            name="name"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel
                                        htmlFor="name"
                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                    >
                                        First Name
                                    </FieldLabel>
                                    <Input
                                        noRing
                                        {...field}
                                        type="text"
                                        id="name"
                                        className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                        placeholder="Enter your full name"
                                        disabled={isPending}
                                        aria-label="name"
                                        aria-invalid={fieldState.invalid}
                                        aria-describedby={fieldState.invalid ? "name-error" : undefined}
                                    />
                                    {fieldState.invalid && (
                                        <FieldError id="name-error" errors={[fieldState.error]} />
                                    )}
                                </Field>
                            )}
                        />
                        <div className="grid grid-cols-2 gap-4">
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
                                            className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                            placeholder="Enter user email"
                                            disabled={isPending}
                                            aria-label="user email"
                                            aria-invalid={fieldState.invalid}
                                            aria-describedby={fieldState.invalid ? "email-error" : undefined}
                                        />
                                        {fieldState.invalid && (
                                            <FieldError id="email-error" errors={[fieldState.error]} />
                                        )}
                                    </Field>
                                )}
                            />
                            <Controller
                                name="phone"
                                control={control}
                                render={({ field, fieldState }) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel
                                            htmlFor="phone"
                                            className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                        >
                                            Phone
                                        </FieldLabel>
                                        <Input
                                            noRing
                                            {...field}
                                            type="text"
                                            id="phone"
                                            maxLength={10}
                                            className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                            placeholder="Enter user phone"
                                            disabled={isPending}
                                            aria-label="user phone"
                                            aria-invalid={fieldState.invalid}
                                            aria-describedby={fieldState.invalid ? "phone-error" : undefined}
                                        />
                                        {fieldState.invalid && (
                                            <FieldError id="phone-error" errors={[fieldState.error]} />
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
                        disabled={isPending || !isValid || isSame}
                        className="styled-shape rounded-lg w-full py-5 mt-6 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] font-bold text-sm transition-colors shadow-md shadow-[#214079]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-95 active:translate-y-0.5 active:shadow-sm"
                    >
                        {isPending ? <Spinner className="h-5 w-5"/> : "Save profile"}
                    </Button>
                </Field>
            </form>
        </div>
    )
}
export default UserUpdateForm