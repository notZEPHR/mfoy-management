'use client'

import {Controller, useForm, useWatch} from "react-hook-form";
import z from "zod";
import {MaintenanceSchema} from "@/lib/form-schemas";
import {zodResolver} from "@hookform/resolvers/zod";
import {Field, FieldError, FieldGroup, FieldLabel, FieldSet} from "@/components/ui/field";
import {Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem} from "@/components/ui/select";
import {Button} from "@/components/ui/button";
import {Spinner} from "@/components/ui/spinner";
import {MAINTENANCE_TYPES} from "@/constants/utils";
import {Textarea} from "@/components/ui/textarea";
import {useNetwork} from "@/components/providers/network-provider";
import {setMaintenance} from "@/lib/actions/lodge/rooms/mutations";
import {useMutation, useQueryClient } from "@tanstack/react-query";
import {useOrg} from "@/lib/context/org-context";
import { toast } from "sonner";
import {AnimatePresence, MotionDiv} from "@/app/(root)/_components/lazy-motion";
import {Roles} from "@/types/utils";

type MaintenanceValues = z.input<typeof MaintenanceSchema>

interface MaintenanceFormProps {
    roomId: string
    onSuccess?: () => void
}

const MaintenanceForm = ({ roomId, onSuccess }: MaintenanceFormProps) => {
    const {isOnline} = useNetwork()
    const {activeOrganization, role} = useOrg()

    const { control, handleSubmit } = useForm<MaintenanceValues>({
        resolver: zodResolver(MaintenanceSchema),
        mode: "onBlur",
        defaultValues: {
            roomId,
            type: "plumbing",
            note: ""
        }
    })

    const type = useWatch({ control, name: "type" })

    const isEmpty = !!(roomId && type)

    const orgId = activeOrganization?.id

    const queryClient = useQueryClient()
    const {mutate, isPending} = useMutation({
        mutationKey: ['maintenance', roomId],
        mutationFn: (data: MaintenanceValues) =>setMaintenance(data, role as Roles),
        onMutate: () => {
            const toastId = toast.loading("Logging maintenance...")
            return {toastId}
        },
        onSuccess: (_data, _values, context) => {
            toast.dismiss(context?.toastId)
            toast.success("Maintenance logged successfully")
            queryClient.invalidateQueries({queryKey: ['rooms', orgId]})
            onSuccess?.()
        },
        onError: (_error, _values, context) => {
            toast.dismiss(context?.toastId)
        },
    })

    const onSubmit = (data: MaintenanceValues) => {
        mutate(data)
    }

    return (
        <div className="max-h-[70vh] overflow-y-auto px-1 py-1">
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
                                                disabled={isPending}
                                            >
                                                <SelectTrigger
                                                    id="type-trigger"
                                                    aria-invalid={fieldState.invalid}
                                                    className="cursor-pointer w-full p-5 h-13 styled-shape rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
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
                                                noRing
                                                value={field.value ?? ""}
                                                onChange={field.onChange}
                                                placeholder="Describe the maintenance work"
                                                className="min-h-30 border border-border bg-background styled-shape"
                                                disabled={isPending}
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
                        <div className="bg-[#214079]/8 border border-[#214079]/15 styled-shape rounded-lg p-3 mt-5">
                            <p className="text-xs text-[#214079] font-semibold">Room will be marked as under maintenance</p>
                            <p className="text-[10px] text-[#214079] mt-0.5">Room becomes unavailable for new bookings until resolved</p>
                        </div>
                        <Field className="flex flex-col items-end gap-3 pt-4">
                            <Button
                                type="submit"
                                disabled={isPending || !isEmpty || !isOnline}
                                className="w-full py-3 mt-6 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] font-bold text-sm transition-colors shadow-md shadow-[#214079]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none"
                            >
                                {isPending ? <Spinner className="h-5 w-5"/> : "Log Maintenance"}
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
        </div>
    )
}
export default MaintenanceForm