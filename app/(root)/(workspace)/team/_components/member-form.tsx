'use client'

import {Controller, useForm, useWatch} from "react-hook-form";
import z from "zod";
import {MemberSchema} from "@/lib/form-schemas";
import {zodResolver} from "@hookform/resolvers/zod";
import {Field, FieldError, FieldGroup, FieldLabel, FieldSet} from "@/components/ui/field";
import {Input} from "@/components/ui/input";
import {Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem} from "@/components/ui/select";
import {Button} from "@/components/ui/button";
import {Spinner} from "@/components/ui/spinner";
import Uploader from "@/components/uploader";
import {cn} from "@/lib/utils";
import {useNetwork} from "@/components/providers/network-provider";

type MembersValues = z.input<typeof MemberSchema>

interface MemberFormProps {
    mode: "add" | "edit"
    defaultValues?: MembersValues
}

const MemberForm = ({ mode, defaultValues }: MemberFormProps) => {
    const {isOnline} = useNetwork()

    const { control, formState: {isSubmitting, isValid}, handleSubmit } = useForm<MembersValues>({
        resolver: zodResolver(MemberSchema),
        mode: "onTouched",
        defaultValues: defaultValues ?? {
            name: "",
            isUser: false,
            email: "",
            role: "",
            status: "",
            image: null
        }
    })

    const isUser = useWatch({ control, name: "isUser" })

    const roles = [
        { label: "Owner", value: "owner" },
        { label: "Administrator", value: "administrator" },
        { label: "Member", value: "member" },
    ]

    const onSubmit = (values: MembersValues) => {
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
                                        Full Name
                                    </FieldLabel>
                                    <Input
                                        noRing
                                        {...field}
                                        type="text"
                                        id="name"
                                        className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                        placeholder="Somoye Ligombela"
                                        disabled={isSubmitting}
                                        aria-label="user name"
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
                            name="isUser"
                            control={control}
                            render={({ field }) => (
                                <Field>
                                    <div
                                        onClick={() => field.onChange(!field.value)}
                                        className="flex items-center justify-between p-4 styled-shape rounded-lg border border-border bg-background cursor-pointer hover:border-[#214079]/40 transition-colors"
                                    >
                                        <div>
                                            <p className="text-sm font-semibold text-foreground">Give app access</p>
                                            <p className="text-xs text-muted-foreground mt-0.5">This person will be invited to sign in and use the app</p>
                                        </div>
                                        <div
                                            className={cn(
                                                "w-10 h-6 rounded-full transition-colors relative shrink-0",
                                                field.value ? "bg-[#214079]" : "bg-muted"
                                            )}
                                        >
                                            <div
                                                className={cn(
                                                    "absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform shadow-sm",
                                                    field.value && "translate-x-4"
                                                )}
                                            />
                                        </div>
                                    </div>
                                </Field>
                            )}
                        />
                        {isUser && (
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
                                            placeholder="somoyeligombela@gmail.com"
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
                        )}
                        <div className="grid grid-cols-2 gap-4">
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
                                                className="cursor-pointer w-full p-5 h-13 styled-shape rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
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
                                                className="cursor-pointer w-full p-5 h-13 styled-shape rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                            >
                                                <SelectValue placeholder="Select status"/>
                                            </SelectTrigger>
                                            <SelectContent alignItemWithTrigger={false}>
                                                <SelectGroup>
                                                    <SelectItem value="active" className="cursor-pointer">Active</SelectItem>
                                                    <SelectItem value="on-leave" className="cursor-pointer">On Leave</SelectItem>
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
                        <Controller
                            name="image"
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel
                                        htmlFor="image"
                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                    >
                                        Image <span className="italic text-muted-foreground/90 font-medium lowercase">(Optional)</span>
                                    </FieldLabel>
                                    <Uploader
                                        value={field.value ?? ""}
                                        accept="image/png,image/jpeg"
                                        description="PNG or JPEG only"
                                        onChange={field.onChange}
                                        disabled={isSubmitting}
                                        error={fieldState.invalid}
                                    />
                                    {fieldState.invalid && (
                                        <FieldError id="image-error" errors={[fieldState.error]} />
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
                        className="styled-shape rounded-lg w-full py-5 mt-6 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] font-bold text-sm transition-colors shadow-md shadow-[#214079]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-95 active:translate-y-0.5 active:shadow-sm"
                    >
                        {isSubmitting ? <Spinner className="h-5 w-5"/> : mode === "edit" ? "Save changes" : "Invite"}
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
export default MemberForm