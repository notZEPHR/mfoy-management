'use client'

import {Controller, useForm, useWatch} from "react-hook-form";
import z from "zod";
import {RoomSchema} from "@/lib/form-schemas";
import {zodResolver} from "@hookform/resolvers/zod";
import {Field, FieldError, FieldGroup, FieldLabel, FieldSet} from "@/components/ui/field";
import {Input} from "@/components/ui/input";
import {Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem} from "@/components/ui/select";
import {Button} from "@/components/ui/button";
import {Spinner} from "@/components/ui/spinner";
import {ROOM_STATUS, ROOM_TYPES} from "@/constants/utils";
import {useNetwork} from "@/components/providers/network-provider";
import {addRoom, updateRoom} from "@/lib/actions/lodge/rooms/mutations";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {AnimatePresence, MotionDiv} from "@/app/(root)/_components/lazy-motion";
import { useState } from "react";
import {useOrg} from "@/lib/context/org-context";
import SuccessAnimation from "@/app/(root)/_components/success-animation";
import {room} from "@/drizzle/schema/room-schema";
import {Roles} from "@/types/utils";

type RoomValues = z.input<typeof RoomSchema>
type Room = typeof room.$inferInsert

interface RoomFormProps {
    mode: "add" | "edit"
    defaultValues?: Room
    onCompleteChange?: (isComplete: boolean) => void
    onClose?: () => void
}

const RoomForm = ({ mode, defaultValues, onCompleteChange, onClose }: RoomFormProps) => {
    const {isOnline} = useNetwork()
    const {activeOrganization, role} = useOrg()
    const [isComplete, setIsComplete] = useState(false)

    const { control, handleSubmit, reset } = useForm<RoomValues>({
        resolver: zodResolver(RoomSchema),
        mode: "onBlur",
        defaultValues: defaultValues ?? {
            number: "",
            type: "single",
            price: 0,
            status: "available"
        }
    })

    const maintenanceOrOccupied = mode === "edit" && (defaultValues?.status === "maintenance" || defaultValues?.status === "occupied")

    const number = useWatch({ control, name: "number" });
    const type = useWatch({ control, name: "type" });
    const price = useWatch({ control, name: "price" });
    const status = useWatch({ control, name: "status" });

    const isEmpty = !!(number && type && price && status)

    const orgId = activeOrganization?.id
    const queryClient = useQueryClient()
    const {mutate: createRoomMutation, isPending: creatingRoom} = useMutation({
        mutationKey: ["create-room", orgId],
        mutationFn: (values: RoomValues) => addRoom(values, role as Roles),
        onMutate: () => {
            const toastId = toast.loading("Creating room...")
            return { toastId }
        },
        onSuccess: (_data, _values, context) => {
            toast.dismiss(context?.toastId)
            setIsComplete(true);
            onCompleteChange?.(true)
            toast.success("Room created successfully")
            queryClient.invalidateQueries({ queryKey: ["rooms", orgId] })
            queryClient.invalidateQueries({ queryKey: ["activities", orgId] })
        },
        onError: (_error, _values, context) => {
            toast.dismiss(context?.toastId)
        }
    })

    const {mutate: updateRoomMutation, isPending: updatingRoom} = useMutation({
        mutationKey: ["update-room", orgId],
        mutationFn: (values: RoomValues) => updateRoom(values, role as Roles),
        onMutate: () => {
            const toastId = toast.loading("Updating room...")
            return { toastId }
        },
        onSuccess: (_data, _values, context) => {
            toast.dismiss(context?.toastId)
            setIsComplete(true);
            onCompleteChange?.(true)
            toast.success("Room updated successfully")
            queryClient.invalidateQueries({ queryKey: ["rooms", orgId] })
            queryClient.invalidateQueries({ queryKey: ["activities", orgId] })
        },
        onError: (_error, _values, context) => {
            toast.dismiss(context?.toastId)
        }
    })

    const onSubmit = (values: RoomValues) => {
        if (mode === "edit") return updateRoomMutation(values)
        createRoomMutation(values)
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
                                    <div className="grid grid-cols-2 gap-4">
                                        <Controller
                                            name="number"
                                            control={control}
                                            render={({ field, fieldState }) => (
                                                <Field data-invalid={fieldState.invalid}>
                                                    <FieldLabel
                                                        htmlFor="number"
                                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                    >
                                                        Room Number
                                                    </FieldLabel>
                                                    <Input
                                                        noRing
                                                        {...field}
                                                        type="text"
                                                        id="number"
                                                        className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        placeholder="e.g. 501"
                                                        disabled={creatingRoom || updatingRoom}
                                                        aria-label="Room number"
                                                        aria-invalid={fieldState.invalid}
                                                        aria-describedby={fieldState.invalid ? "number-error" : undefined}
                                                    />
                                                    {fieldState.invalid && (
                                                        <FieldError id="number-error" errors={[fieldState.error]} />
                                                    )}
                                                </Field>
                                            )}
                                        />
                                        <Controller
                                            name="type"
                                            control={control}
                                            render={({ field, fieldState }) => (
                                                <Field data-invalid={fieldState.invalid}>
                                                    <FieldLabel
                                                        htmlFor="type"
                                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                    >
                                                        Room type
                                                    </FieldLabel>
                                                    <Select
                                                        items={ROOM_TYPES}
                                                        name="type"
                                                        value={field.value}
                                                        onValueChange={field.onChange}
                                                        disabled={creatingRoom || updatingRoom}
                                                    >
                                                        <SelectTrigger
                                                            id="type-trigger"
                                                            aria-invalid={fieldState.invalid}
                                                            className="cursor-pointer w-full p-5 h-13 styled-shape rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        >
                                                            <SelectValue placeholder="Select room type"/>
                                                        </SelectTrigger>
                                                        <SelectContent alignItemWithTrigger={false}>
                                                            <SelectGroup>
                                                                {ROOM_TYPES.map((c) => (
                                                                    <SelectItem key={c.value} value={c.value} className="cursor-pointer">{c.label}</SelectItem>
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
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <Controller
                                            name="price"
                                            control={control}
                                            render={({ field, fieldState }) => (
                                                <Field data-invalid={fieldState.invalid}>
                                                    <FieldLabel
                                                        htmlFor="price"
                                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                    >
                                                        Price/Night
                                                    </FieldLabel>
                                                    <Input
                                                        noRing
                                                        {...field}
                                                        type="text"
                                                        value={field.value}
                                                        onChange={(e) => field.onChange(Number(e.target.value))}
                                                        id="price"
                                                        className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        placeholder="e.g. 10,000"
                                                        disabled={creatingRoom || updatingRoom}
                                                        aria-label="price"
                                                        aria-invalid={fieldState.invalid}
                                                        aria-describedby={fieldState.invalid ? "price-error" : undefined}
                                                    />
                                                    {fieldState.invalid && (
                                                        <FieldError id="price-error" errors={[fieldState.error]} />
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
                                                        items={ROOM_STATUS}
                                                        name="status"
                                                        value={field.value}
                                                        onValueChange={field.onChange}
                                                        disabled={creatingRoom || updatingRoom || maintenanceOrOccupied || mode === "add"}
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
                                                                {ROOM_STATUS.map((c) => (
                                                                    <SelectItem key={c.value} value={c.value} className="cursor-pointer">{c.label}</SelectItem>
                                                                ))}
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
                                    disabled={creatingRoom || updatingRoom || !isEmpty}
                                    className="styled-shape rounded-lg w-full py-5 mt-6 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] font-bold text-sm transition-colors shadow-md shadow-[#214079]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-95 active:translate-y-0.5 active:shadow-sm"
                                >
                                    {creatingRoom || updatingRoom ? <Spinner className="h-5 w-5"/> : mode === "edit" ? "Save changes" : "Add Room"}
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
                        {mode === "edit" ? "Room updated!" : "Room added!"}
                    </h2>
                    <p className="text-muted-foreground mb-6">
                        {mode === "edit"
                            ? "The room details have been updated."
                            : "The room details have been recorded. You can close this dialog or add another one."}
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
export default RoomForm