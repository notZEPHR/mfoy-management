'use client'

import {Controller, useForm, useWatch} from "react-hook-form";
import z from "zod";
import {UpdateUserSchema} from "@/lib/form-schemas";
import {zodResolver} from "@hookform/resolvers/zod";
import {Field, FieldError, FieldGroup, FieldLabel, FieldSet} from "@/components/ui/field";
import {Input} from "@/components/ui/input";
import {Button} from "@/components/ui/button";
import {Spinner} from "@/components/ui/spinner";
import {getAvatarFallback} from "@/lib/utils";
import {Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select";

type UserUpdateValues = z.input<typeof UpdateUserSchema>

interface UserUpdateFormProps {
    defaultValues: UserUpdateValues
}

const UserUpdateForm = ({ defaultValues }: UserUpdateFormProps) => {
    const { control, formState: {isSubmitting}, handleSubmit } = useForm<UserUpdateValues>({
        resolver: zodResolver(UpdateUserSchema),
        defaultValues
    })

    const fullName = `${defaultValues.firstName} ${defaultValues.lastName}`

    const firstName = useWatch({ control, name: "firstName" })
    const lastName = useWatch({ control, name: "lastName" })
    const email = useWatch({ control, name: "email" })
    const phone = useWatch({ control, name: "phone" })

    const isValid = firstName && lastName && email && phone

    const roles = [
        { label: "Owner", value: "owner" },
        { label: "Administrator", value: "administrator" },
        { label: "Manager", value: "manager" },
        { label: "Member", value: "member" },
    ]

    const onSubmit = (values: UserUpdateValues) => {
        // values.id will be present when mode === "edit"
        console.log(values)
    }

    return (
        <div className="max-h-[70vh] overflow-y-auto px-1 py-1">
            <form onSubmit={handleSubmit(onSubmit)}>
                <FieldGroup>
                    <FieldSet>
                        <div className="flex items-center gap-4 mb-7">
                            <div className="flex items-center justify-center h-20 w-20 bg-muted rounded-xl border border-ring/50">
                                <span className="text-center text-3xl font-bold">{getAvatarFallback(fullName)}</span>
                            </div>
                            <div>
                                <p className="font-bold text-foreground text-base">{defaultValues.firstName}{" "}{defaultValues.lastName}</p>
                                <p className="text-sm text-muted-foreground mb-1.5">{defaultValues.role}</p>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <Controller
                                name="firstName"
                                control={control}
                                render={({ field, fieldState }) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel
                                            htmlFor="first-name"
                                            className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                        >
                                            First Name
                                        </FieldLabel>
                                        <Input
                                            noRing
                                            {...field}
                                            type="text"
                                            id="first-name"
                                            className="w-full p-5 rounded-xl border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                            placeholder="Huaxin Co Ltd"
                                            disabled={isSubmitting}
                                            aria-label="first-name"
                                            aria-invalid={fieldState.invalid}
                                            aria-describedby={fieldState.invalid ? "first-name-error" : undefined}
                                        />
                                        {fieldState.invalid && (
                                            <FieldError id="first-name-error" errors={[fieldState.error]} />
                                        )}
                                    </Field>
                                )}
                            />
                            <Controller
                                name="lastName"
                                control={control}
                                render={({ field, fieldState }) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel
                                            htmlFor="last-name"
                                            className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                        >
                                            Last Name
                                        </FieldLabel>
                                        <Input
                                            noRing
                                            {...field}
                                            type="text"
                                            id="last-name"
                                            className="w-full p-5 rounded-xl border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                            placeholder="Huaxin Co Ltd"
                                            disabled={isSubmitting}
                                            aria-label="last-name"
                                            aria-invalid={fieldState.invalid}
                                            aria-describedby={fieldState.invalid ? "last-name-error" : undefined}
                                        />
                                        {fieldState.invalid && (
                                            <FieldError id="last-name-error" errors={[fieldState.error]} />
                                        )}
                                    </Field>
                                )}
                            />
                        </div>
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
                                        className="w-full p-5 rounded-xl border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                        placeholder="Enter user email"
                                        disabled={isSubmitting}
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
                                            Phone
                                        </FieldLabel>
                                        <Input
                                            noRing
                                            {...field}
                                            type="text"
                                            id="phone"
                                            className="w-full p-5 rounded-xl border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                            placeholder="Enter supplier phone"
                                            disabled={isSubmitting}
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
                            <Controller
                                name="role"
                                control={control}
                                render={({ field, fieldState }) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel
                                            htmlFor="role"
                                            className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                        >
                                            Role
                                        </FieldLabel>
                                        <Select
                                            items={roles}
                                            name="role"
                                            value={field.value}
                                            onValueChange={field.onChange}
                                            disabled={isSubmitting}
                                        >
                                            <SelectTrigger
                                                id="role-trigger"
                                                aria-invalid={fieldState.invalid}
                                                className="cursor-pointer w-full p-5 h-13 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                            >
                                                <SelectValue placeholder="Select role"/>
                                            </SelectTrigger>
                                            <SelectContent alignItemWithTrigger={false}>
                                                <SelectGroup>
                                                    {roles.map((item) => (
                                                        <SelectItem key={item.value} value={item.value} className="cursor-pointer">{item.label}</SelectItem>
                                                    ))}
                                                </SelectGroup>
                                            </SelectContent>
                                        </Select>
                                        {fieldState.invalid && (
                                            <FieldError id="role-error" errors={[fieldState.error]} />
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
                        {isSubmitting ? <Spinner className="h-5 w-5"/> : "Save profile"}
                    </Button>
                </Field>
            </form>
        </div>
    )
}
export default UserUpdateForm