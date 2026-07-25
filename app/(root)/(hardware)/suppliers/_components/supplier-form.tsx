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
import {useNetwork} from "@/components/providers/network-provider";
import {addSupplier, updateSupplier} from "@/lib/actions/hardware/suppliers/mutations";
import {useOrg} from "@/lib/context/org-context";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import SuccessAnimation from "@/app/(root)/_components/success-animation";
import {AnimatePresence, MotionDiv} from "@/app/(root)/_components/lazy-motion";
import { useState } from "react";
import {Roles} from "@/types/utils";

type SupplierValues = z.input<typeof SupplierSchema>

interface SupplierFormProps {
    mode: "add" | "edit"
    defaultValues?: SupplierValues
    onCompleteChange?: (completed: boolean) => void
    onClose?: () => void
}

const SupplierForm = ({ mode, defaultValues, onCompleteChange, onClose }: SupplierFormProps) => {
    const {isOnline} = useNetwork()
    const {activeOrganization, role} = useOrg()
    const [isComplete, setIsComplete] = useState<boolean>(false)
    const orgId = activeOrganization?.id

    const { control, handleSubmit, reset } = useForm<SupplierValues>({
        resolver: zodResolver(SupplierSchema),
        mode: "onBlur",
        defaultValues: defaultValues ?? {
            name: "",
            contact: "",
            phone: "",
            email: "",
            region: "",
            country: "TZ",
            status: "active",
        }
    })

    const name = useWatch({ control, name: "name" });
    const region = useWatch({ control, name: "region" });
    const country = useWatch({ control, name: "country" });
    const status = useWatch({ control, name: "status" });

    const isEmpty = !!(name && region && country && status)

    const countries = [
        { label: "Tanzania", value: "TZ" },
        { label: "Kenya", value: "KE" },
        { label: "Uganda", value: "UG" },
        { label: "China", value: "CHN" },
    ]

    const queryClient = useQueryClient()
    const {mutate: addSupplierMutation, isPending: addingSupplier} = useMutation({
        mutationKey: ["add-supplier", orgId],
        mutationFn: async (values: SupplierValues) => addSupplier(values, role as Roles),
        onMutate: () => {
            const toastId = toast.loading("Adding supplier...")
            return {toastId}
        },
        onSuccess: (_data, _values, context) => {
            toast.dismiss(context?.toastId)
            setIsComplete(true);
            onCompleteChange?.(true)
            toast.success("Supplier added successfully")
            queryClient.invalidateQueries({queryKey: ["suppliers", orgId]})
            queryClient.invalidateQueries({queryKey: ['activities', orgId]})
        },
        onError: (error, _values, context) => {
            toast.dismiss(context?.toastId)
            toast.error(error.message || "Failed to update supplier")
        },
    })

    const {mutate: updateSupplierMutation, isPending: updatingSupplier} = useMutation({
        mutationKey: ["update-supplier", orgId],
        mutationFn: async (values: SupplierValues) => updateSupplier(values, role as Roles),
        onMutate: () => {
            const toastId = toast.loading("Updating supplier...")
            return {toastId}
        },
        onSuccess: (_data, _values, context) => {
            toast.dismiss(context?.toastId)
            setIsComplete(true);
            onCompleteChange?.(true)
            toast.success("Supplier updated successfully")
            queryClient.invalidateQueries({queryKey: ["suppliers", orgId]})
            queryClient.invalidateQueries({queryKey: ['activities', orgId]})
        },
        onError: (error, _values, context) => {
            toast.dismiss(context?.toastId)
            toast.error(error.message || "Failed to update supplier")
            onCompleteChange?.(false)
        }
    })

    const onSubmit = (values: SupplierValues) => {
        if (mode === "edit") return updateSupplierMutation(values)
        addSupplierMutation(values)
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
                                                    className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                    placeholder="e.g. Huaxin Co Ltd"
                                                    disabled={addingSupplier || updatingSupplier}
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
                                                    className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                    placeholder="Enter supplier contact name"
                                                    disabled={addingSupplier || updatingSupplier}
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
                                                    className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                    placeholder="Enter supplier email"
                                                    disabled={addingSupplier || updatingSupplier}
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
                                                        className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        placeholder="e.g. 0712345678"
                                                        disabled={addingSupplier || updatingSupplier}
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
                                                        className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        placeholder="e.g. Dar es salaam"
                                                        disabled={addingSupplier || updatingSupplier}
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
                                                        disabled={addingSupplier || updatingSupplier}
                                                    >
                                                        <SelectTrigger
                                                            id="country-trigger"
                                                            aria-invalid={fieldState.invalid}
                                                            className="cursor-pointer w-full p-5 h-13 styled-shape rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        >
                                                            <SelectValue placeholder="Select country"/>
                                                        </SelectTrigger>
                                                        <SelectContent alignItemWithTrigger={false} className="rounded-lg styled-shape">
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
                                                        disabled={addingSupplier || updatingSupplier}
                                                    >
                                                        <SelectTrigger
                                                            id="status-trigger"
                                                            aria-invalid={fieldState.invalid}
                                                            className="cursor-pointer w-full p-5 h-13 styled-shape rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        >
                                                            <SelectValue placeholder="Select status"/>
                                                        </SelectTrigger>
                                                        <SelectContent alignItemWithTrigger={false} className="rounded-lg styled-shape">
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
                            <Field className="flex flex-col items-end gap-3 pt-4">
                                <Button
                                    type="submit"
                                    disabled={addingSupplier || updatingSupplier || !isEmpty || !isOnline}
                                    className="w-full py-5 mt-6 styled-shape rounded-lg bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] font-bold text-sm transition-colors shadow-md shadow-[#214079]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-95 active:translate-y-0.5 active:shadow-sm"
                                >
                                    {(addingSupplier || updatingSupplier) ? <Spinner className="h-5 w-5"/> : mode === "edit" ? "Save changes" : "Add supplier"}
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
                        {mode === "edit" ? "Supplier updated!" : "Supplier added!"}
                    </h2>
                    <p className="text-muted-foreground mb-6">
                        {mode === "edit"
                            ? "The supplier details have been updated."
                            : "The supplier details have been recorded. You can close this dialog or add another one."}
                    </p>
                    {mode === "add" ? (
                        <Button
                            className="styled-shape rounded-lg bg-ring hover:bg-[#1A3260] text-white text-sm transition-colors shadow-sm active:scale-95 active:translate-y-0.5 active:shadow-sm cursor-pointer"
                            onClick={resetAll}
                        >
                            Create Another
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
export default SupplierForm