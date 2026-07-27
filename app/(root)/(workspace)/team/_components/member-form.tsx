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
import {addStaff, updateStaff} from "@/lib/actions/staff/mutations";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {useEffect, useState } from "react";
import SuccessAnimation from "@/app/(root)/_components/success-animation";
import {AnimatePresence, MotionDiv} from "@/app/(root)/_components/lazy-motion";
import {useOrg} from "@/lib/context/org-context";
import {Roles} from "@/types/utils";

export type MembersValues = z.input<typeof MemberSchema>

interface MemberFormProps {
    mode: "add" | "edit"
    defaultValues?: MembersValues
    onCompleteChange?: (isComplete: boolean) => void
    onClose?: () => void
}

const MemberForm = ({ mode, defaultValues, onCompleteChange, onClose }: MemberFormProps) => {
    const {isOnline} = useNetwork()
    const {activeOrganization, role} = useOrg()
    const [isComplete, setIsComplete] = useState(false)
    const [uploading, setUploading] = useState(false)

    const { control, handleSubmit, setValue, reset } = useForm<MembersValues>({
        resolver: zodResolver(MemberSchema),
        mode: "onBlur",
        defaultValues: defaultValues ?? {
            name: "",
            gender: "male",
            isUser: false,
            email: "",
            phone: "",
            role: "member",
            position: "",
            isReceptionist: false,
            status: "active",
            image: null
        }
    })

    const isUser = useWatch({ control, name: "isUser" });
    const name = useWatch({ control, name: "name" });
    const gender = useWatch({ control, name: "gender" });
    const phone = useWatch({ control, name: "phone" });
    const userRole = useWatch({ control, name: "role" });
    const position = useWatch({ control, name: "position" });
    const status = useWatch({ control, name: "status" });

    const isEmpty = !!(name && gender && phone && userRole && position && status)

    useEffect(() => {
        if (isUser) {
            setValue("role", "admin", { shouldValidate: true})
        }
    }, [isUser, setValue]);

    const genders = [
        { label: "Male", value: "male" },
        { label: "Female", value: "female" },
    ]

    const roles = isUser ? [
        { label: "Owner", value: "owner" },
        { label: "Administrator", value: "admin" },
    ] : [
        { label: "Owner", value: "owner" },
        { label: "Administrator", value: "admin" },
        { label: "Member", value: "member" },
    ]

    const orgId = activeOrganization?.id
    const queryClient = useQueryClient()
    const {mutate: addStaffMutation, isPending: addingStaff} = useMutation({
        mutationKey: ["add-staff"],
        mutationFn: (values: MembersValues) => addStaff(values, role as Roles),
        onMutate: () => {
            const toastId = toast.loading("Adding staff...")
            return { toastId }
        },
        onSuccess: (_data, _values, context) => {
            toast.dismiss(context?.toastId)
            setIsComplete(true);
            onCompleteChange?.(true)
            toast.success("Staff added successfully")
            queryClient.invalidateQueries({ queryKey: ["staff", orgId]})
            queryClient.invalidateQueries({ queryKey: ["activities", orgId]})
            queryClient.invalidateQueries({ queryKey: ['notifications', orgId]})
            queryClient.invalidateQueries({ queryKey: ["invitations", orgId]})
            queryClient.invalidateQueries({ queryKey: ["receptionists", orgId]})
        },
        onError: (_error, _values, context) => {
            toast.dismiss(context?.toastId)
        },
    })

    const {mutate: updateStaffMutation, isPending: updatingStaff} = useMutation({
        mutationKey: ["update-staff"],
        mutationFn: (values: MembersValues) => updateStaff(values, role as Roles),
        onMutate: () => {
            const toastId = toast.loading("Updating staff...")
            return { toastId }
        },
        onSuccess: (_data, _values, context) => {
            toast.dismiss(context?.toastId)
            setIsComplete(true);
            onCompleteChange?.(true)
            toast.success("Staff updated successfully")
            queryClient.invalidateQueries({ queryKey: ["staff", orgId]})
            queryClient.invalidateQueries({ queryKey: ["activities", orgId]})
            queryClient.invalidateQueries({ queryKey: ["receptionists", orgId]})
        },
        onError: (_error, _values, context) => {
            toast.dismiss(context?.toastId)
        },
    })

    const onSubmit = (values: MembersValues) => {
        if (mode === "edit") return updateStaffMutation(values)
        addStaffMutation(values)
    }

    const resetAll = () => {
        setIsComplete(false);
        onCompleteChange?.(false)
        reset(defaultValues)
    }

    return (
        <div className="max-h-[70vh] overflow-y-auto px-1 py-1">
            {!isComplete ? (
                <AnimatePresence>
                    <MotionDiv
                        initial="hidden"
                        animate="visible"
                        exit="exit"
                        transition={{duration: 0.3}}
                    >
                        <form onSubmit={handleSubmit(onSubmit)}>
                            <FieldGroup>
                                <FieldSet>
                                    <Controller
                                        name="isUser"
                                        control={control}
                                        render={({ field }) => (
                                            <Field>
                                                <div
                                                    onClick={() => {
                                                        const next = !field.value
                                                        field.onChange(next)
                                                        if (!next) {
                                                            setValue("email", "", { shouldValidate: true})
                                                        }
                                                    }}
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
                                                    placeholder="e.g. Somoye Ligombela"
                                                    disabled={addingStaff || updatingStaff}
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
                                                        disabled={addingStaff || updatingStaff}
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
                                            name="gender"
                                            control={control}
                                            render={({ field, fieldState }) => (
                                                <Field data-invalid={fieldState.invalid}>
                                                    <FieldLabel
                                                        htmlFor="gender"
                                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                    >
                                                        Gender
                                                    </FieldLabel>
                                                    <Select
                                                        items={genders}
                                                        name="gender"
                                                        value={field.value}
                                                        onValueChange={field.onChange}
                                                        disabled={addingStaff || updatingStaff}
                                                    >
                                                        <SelectTrigger
                                                            id="gender-trigger"
                                                            aria-invalid={fieldState.invalid}
                                                            className="cursor-pointer w-full p-5 h-13 styled-shape rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        >
                                                            <SelectValue placeholder="Select gender"/>
                                                        </SelectTrigger>
                                                        <SelectContent alignItemWithTrigger={false}>
                                                            <SelectGroup>
                                                                {genders.map((item) => (
                                                                    <SelectItem key={item.value} value={item.value} className="cursor-pointer">{item.label}</SelectItem>
                                                                ))}
                                                            </SelectGroup>
                                                        </SelectContent>
                                                    </Select>
                                                    {fieldState.invalid && (
                                                        <FieldError id="gender-error" errors={[fieldState.error]} />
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
                                                        className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        placeholder="e.g. 0712345678"
                                                        disabled={addingStaff || updatingStaff}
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
                                                        disabled={addingStaff || updatingStaff}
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
                                                        disabled={addingStaff || updatingStaff}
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
                                        name="position"
                                        control={control}
                                        render={({ field, fieldState }) => (
                                            <Field data-invalid={fieldState.invalid}>
                                                <FieldLabel
                                                    htmlFor="position"
                                                    className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                >
                                                    Job Position
                                                </FieldLabel>
                                                <Input
                                                    noRing
                                                    {...field}
                                                    type="text"
                                                    id="position"
                                                    className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                    placeholder="e.g. Accountant"
                                                    disabled={addingStaff || updatingStaff}
                                                    aria-label="staff position"
                                                    aria-invalid={fieldState.invalid}
                                                    aria-describedby={fieldState.invalid ? "position-error" : undefined}
                                                />
                                                {fieldState.invalid && (
                                                    <FieldError id="position-error" errors={[fieldState.error]} />
                                                )}
                                            </Field>
                                        )}
                                    />
                                    <Controller
                                        name="isReceptionist"
                                        control={control}
                                        render={({ field }) => (
                                            <Field>
                                                <div
                                                    onClick={() => field.onChange(!field.value)}
                                                    className="flex items-center justify-between p-4 styled-shape rounded-lg border border-border bg-background cursor-pointer hover:border-[#214079]/40 transition-colors"
                                                >
                                                    <div>
                                                        <p className="text-sm font-semibold text-foreground">Front-desk receptionist</p>
                                                        <p className="text-xs text-muted-foreground mt-0.5">Bookings and receipts can be attributed to this person</p>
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
                                                    onUploadingChange={setUploading}
                                                    disabled={addingStaff || updatingStaff}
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
                                    disabled={addingStaff || updatingStaff || !isOnline || !isEmpty || uploading}
                                    className="styled-shape rounded-lg w-full py-5 mt-6 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] font-bold text-sm transition-colors shadow-md shadow-[#214079]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-95 active:translate-y-0.5 active:shadow-sm"
                                >
                                    {(addingStaff || updatingStaff) ? <Spinner className="h-5 w-5"/> : mode === "edit" ? "Save changes" : "Add member"}
                                </Button>
                                {!isOnline && (
                                    <p className="text-xs text-yellow-600 font-medium">
                                        You must be online to perform this action
                                    </p>
                                )}
                            </Field>
                        </form>
                    </MotionDiv>
                </AnimatePresence>
            ) : (
                <MotionDiv
                    initial={{opacity: 0, scale: 0.9}}
                    animate={{opacity: 1, scale: 1}}
                    transition={{duration: 0.5}}
                    className="text-center py-10"
                >
                    <div className="inline-flex items-center justify-center">
                        <SuccessAnimation/>
                    </div>
                    <h2 className="text-2xl font-bold mb-2 text-ring">
                        {mode === "edit" ? "Member updated!" : "Member added!"}
                    </h2>
                    <p className="text-muted-foreground mb-6">
                        {mode === "edit"
                            ? "The member's details have been updated."
                            : "The member's details have been recorded. You can close this dialog or add another member."}
                    </p>
                    {mode === "add" ? (
                        <Button
                            className="styled-shape rounded-lg bg-ring hover:bg-[#1A3260] text-white text-sm transition-colors shadow-sm active:scale-95 active:translate-y-0.5 active:shadow-sm cursor-pointer"
                            onClick={resetAll}
                        >
                            Add Another
                        </Button>
                    ) : (
                        <Button
                            className="styled-shape rounded-lg bg-ring hover:bg-[#1A3260] text-white text-sm transition-colors shadow-sm active:scale-95 active:translate-y-0.5 active:shadow-sm cursor-pointer"
                            onClick={onClose}
                        >
                            Close
                        </Button>
                    )}
                </MotionDiv>
            )}

        </div>
    )
}
export default MemberForm