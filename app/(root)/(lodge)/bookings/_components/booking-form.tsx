'use client'

import {Controller, useForm, useWatch} from "react-hook-form";
import z from "zod";
import {BookingSchema} from "@/lib/form-schemas";
import {zodResolver} from "@hookform/resolvers/zod";
import {Field, FieldError, FieldGroup, FieldLabel, FieldSet} from "@/components/ui/field";
import {Input} from "@/components/ui/input";
import {Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem} from "@/components/ui/select";
import {Button} from "@/components/ui/button";
import {Spinner} from "@/components/ui/spinner";
import {BOOKING_STATUS, PAYMENT_METHODS} from "@/constants/utils";
import {useCallback, useEffect, useMemo, useState } from "react";
import {useNetwork} from "@/components/providers/network-provider";
import {useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {useOrg} from "@/lib/context/org-context";
import {cn, formatDate, toDateInputValue} from "@/lib/utils";
import {addBooking, updateBooking} from "@/lib/actions/lodge/bookings/mutations";
import {listShifts, resolveShiftReceptionist} from "@/lib/actions/lodge/reception/queries";
import { toast } from "sonner";
import SuccessAnimation from "@/app/(root)/_components/success-animation";
import {AnimatePresence, MotionDiv} from "@/app/(root)/_components/lazy-motion";
import {Roles, Room} from "@/types/utils";

export type BookingValues = z.input<typeof BookingSchema>

interface BookingFormProps {
    mode: "add" | "edit"
    roomData?: Room[]
    loadingRooms?: boolean
    roomId?: string
    existingBookings?: { guestName: string, checkIn: Date | null, checkOut: Date | null }[]
    defaultValues?: BookingValues
    onCompleteChange?: (isComplete: boolean) => void
    onClose?: () => void
}

const BookingForm = ({ mode, roomData, loadingRooms, roomId, existingBookings = [], defaultValues, onCompleteChange, onClose }: BookingFormProps) => {
    const {isOnline} = useNetwork()
    const {activeOrganization, role} = useOrg()
    const [isComplete, setIsComplete] = useState(false)

    const orgId = activeOrganization?.id;

    const { control, handleSubmit, setValue, reset } = useForm<BookingValues>({
        resolver: zodResolver(BookingSchema),
        defaultValues: defaultValues ?? {
            guestName: "",
            guestPhone: "",
            from: "",
            to: "",
            roomId: roomId ?? "",
            status: "checked-in",
            checkIn: "",
            checkOut: "",
            paymentMethod: "cash",
            amount: 0,
            nights: 0,
            handledByStaffId: null,
            shiftId: null,
        }
    })
    
    const rooms = roomData?.map((room) => {
        return {label: `Room ${room.number}`, value: room.id}
    })

    const guestName = useWatch({ control, name: "guestName" })
    const guestPhone = useWatch({ control, name: "guestPhone" })
    const from = useWatch({ control, name: "from" })
    const to = useWatch({ control, name: "to" })
    const room = useWatch({control, name: "roomId"})
    const status = useWatch({ control, name: "status" })
    const checkIn = useWatch({control, name: "checkIn"})
    const checkOut = useWatch({control, name: "checkOut"})
    const paymentMethod = useWatch({ control, name: "paymentMethod" })
    const amount = useWatch({ control, name: "amount" })
    const nights = useWatch({ control, name: "nights" })
    const shiftId = useWatch({ control, name: "shiftId" })
    const handledByStaffId = useWatch({ control, name: "handledByStaffId" })

    // The booking is attributed to whoever the roster has on the chosen shift
    // today (when the manager records it). Resolving here, and requiring a match
    // below, is what guarantees no booking is left unattributed.
    const today = useMemo(() => toDateInputValue(new Date()), [])

    const { data: shifts = [] } = useQuery({
        queryKey: ["shifts", orgId],
        queryFn: () => listShifts(role as Roles),
        enabled: !!orgId,
    })

    const { data: resolvedReceptionist, isFetching: resolvingReceptionist } = useQuery({
        queryKey: ["resolve-receptionist", orgId, shiftId, today],
        queryFn: () => resolveShiftReceptionist(shiftId as string, today, role as Roles),
        enabled: !!orgId && !!shiftId,
    })

    useEffect(() => {
        if (!shiftId) return
        setValue("handledByStaffId", resolvedReceptionist?.staffId ?? null)
    }, [resolvedReceptionist, shiftId, setValue])

    const isEmpty = !!(guestName && guestPhone && from && to && room && status && checkIn && checkOut && paymentMethod && amount && nights && shiftId && handledByStaffId)

    const conflictingBooking = existingBookings.find((b) =>
        checkIn && checkOut && b.checkIn && b.checkOut &&
        new Date(checkIn) < new Date(b.checkOut) &&
        new Date(checkOut) > new Date(b.checkIn)
    )

    const getRoomPrice = useCallback((roomId: string) => {
        const room = roomData?.find((r) => r.id === roomId)
        return room ? room.price : 0
    }, [roomData])

    useEffect(() => {
        if (checkIn && checkOut) {
            const start = new Date(checkIn)
            const end = new Date(checkOut)
            const nights = Math.max(0, Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)))
            setValue("nights", nights)
        }
    }, [checkIn, checkOut, setValue])

    useEffect(() => {
        if (room && checkIn && checkOut) {
            const roomPrice = Number(getRoomPrice(room))
            const start = new Date(checkIn)
            const end = new Date(checkOut)
            const nights = Math.max(0, Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)))
            setValue("amount", roomPrice * nights)
        }
    }, [room, checkIn, checkOut, setValue, getRoomPrice])

    const queryClient = useQueryClient()
    const {mutate: createBookingMutation, isPending: creatingBooking} = useMutation({
        mutationKey: ['create-booking', orgId, room],
        mutationFn: (values: BookingValues) => addBooking(values, role as Roles),
        onMutate: () => {
            const toastId = toast.loading("Creating booking...")
            return {toastId}
        },
        onSuccess: (_data, _values, context) => {
            toast.dismiss(context?.toastId)
            setIsComplete(true);
            onCompleteChange?.(true)
            toast.success("Booking created successfully")
            queryClient.invalidateQueries({ queryKey: ["bookings", orgId] })
            queryClient.invalidateQueries({ queryKey: ["items", orgId] })
            queryClient.invalidateQueries({ queryKey: ["rooms", orgId] })
            queryClient.invalidateQueries({ queryKey: ["activities", orgId] })
        },
        onError: (_error, _values, context) => {
            toast.dismiss(context?.toastId)
        }
    })

    const {mutate: updateBookingMutation, isPending: updatingBooking} = useMutation({
        mutationKey: ['update-booking', orgId, room],
        mutationFn: (values: BookingValues) => updateBooking(values, role as Roles),
        onMutate: () => {
            const toastId = toast.loading("Updating booking...")
            return {toastId}
        },
        onSuccess: (_data, _values, context) => {
            toast.dismiss(context?.toastId)
            setIsComplete(true);
            onCompleteChange?.(true)
            toast.success("Booking updated successfully")
            queryClient.invalidateQueries({ queryKey: ["bookings", orgId] })
            queryClient.invalidateQueries({ queryKey: ["items", orgId] })
            queryClient.invalidateQueries({ queryKey: ["rooms", orgId] })
            queryClient.invalidateQueries({ queryKey: ["activities", orgId] })
        },
        onError: (_error, _values, context) => {
            toast.dismiss(context?.toastId)
        }
    })

    const onSubmit = (values: BookingValues) => {
        if (mode === "edit") return updateBookingMutation(values)
        createBookingMutation(values)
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
                            {existingBookings?.length > 0 && (
                                <div className="bg-amber-500/8 border border-amber-500/15 styled-shape rounded-lg p-3 mb-4">
                                    <p className="text-xs font-semibold text-amber-700 mb-1.5">Upcoming reservations for this room</p>
                                    <div className="space-y-1">
                                        {existingBookings?.map((b, i) => (
                                            <p key={i} className="text-[11px] text-amber-600">
                                                {b.guestName} — {formatDate(b.checkIn)} → {formatDate(b.checkOut)}
                                            </p>
                                        ))}
                                    </div>
                                </div>
                            )}
                            <FieldGroup>
                                <FieldSet>
                                    <Controller
                                        name="guestName"
                                        control={control}
                                        render={({ field, fieldState }) => (
                                            <Field data-invalid={fieldState.invalid}>
                                                <FieldLabel
                                                    htmlFor="guest-name"
                                                    className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                >
                                                    Guest Name
                                                </FieldLabel>
                                                <Input
                                                    noRing
                                                    {...field}
                                                    type="text"
                                                    id="guest-name"
                                                    className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                    placeholder="Somoye Ligombela"
                                                    disabled={creatingBooking || updatingBooking}
                                                    aria-label="guest name"
                                                    aria-invalid={fieldState.invalid}
                                                    aria-describedby={fieldState.invalid ? "guest-name-error" : undefined}
                                                />
                                                {fieldState.invalid && (
                                                    <FieldError id="guest-name-error" errors={[fieldState.error]} />
                                                )}
                                            </Field>
                                        )}
                                    />
                                    <div className="grid grid-cols-2 gap-4">
                                        <Controller
                                            name="guestPhone"
                                            control={control}
                                            render={({ field, fieldState }) => (
                                                <Field data-invalid={fieldState.invalid}>
                                                    <FieldLabel
                                                        htmlFor="guest-phone"
                                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                    >
                                                        Phone number
                                                    </FieldLabel>
                                                    <Input
                                                        noRing
                                                        {...field}
                                                        type="text"
                                                        id="guest-phone"
                                                        className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        placeholder="0712345678"
                                                        disabled={creatingBooking || updatingBooking}
                                                        aria-label="guest phone"
                                                        aria-invalid={fieldState.invalid}
                                                        aria-describedby={fieldState.invalid ? "guest-phone-error" : undefined}
                                                    />
                                                    {fieldState.invalid && (
                                                        <FieldError id="guest-phone-error" errors={[fieldState.error]} />
                                                    )}
                                                </Field>
                                            )}
                                        />
                                        <Controller
                                            name="paymentMethod"
                                            control={control}
                                            render={({ field, fieldState }) => (
                                                <Field data-invalid={fieldState.invalid}>
                                                    <FieldLabel
                                                        htmlFor="payment-method"
                                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                    >
                                                        Payment method
                                                    </FieldLabel>
                                                    <Select
                                                        items={PAYMENT_METHODS}
                                                        name="payment-method"
                                                        value={field.value}
                                                        onValueChange={field.onChange}
                                                        disabled={creatingBooking || updatingBooking}
                                                    >
                                                        <SelectTrigger
                                                            id="payment-method-trigger"
                                                            aria-invalid={fieldState.invalid}
                                                            className="cursor-pointer w-full p-5 h-13 styled-shape rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        >
                                                            <SelectValue placeholder="Select method"/>
                                                        </SelectTrigger>
                                                        <SelectContent alignItemWithTrigger={false}>
                                                            <SelectGroup>
                                                                {PAYMENT_METHODS.map((c) => (
                                                                    <SelectItem key={c.value} value={c.value} className="cursor-pointer">{c.label}</SelectItem>
                                                                ))}
                                                            </SelectGroup>
                                                        </SelectContent>
                                                    </Select>
                                                    {fieldState.invalid && (
                                                        <FieldError id="payment-method-error" errors={[fieldState.error]} />
                                                    )}
                                                </Field>
                                            )}
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <Controller
                                            name="from"
                                            control={control}
                                            render={({ field, fieldState }) => (
                                                <Field data-invalid={fieldState.invalid}>
                                                    <FieldLabel
                                                        htmlFor="from"
                                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                    >
                                                        From
                                                    </FieldLabel>
                                                    <Input
                                                        noRing
                                                        {...field}
                                                        type="text"
                                                        id="from"
                                                        className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        placeholder="Dar es salaam"
                                                        disabled={creatingBooking || updatingBooking}
                                                        aria-label="from"
                                                        aria-invalid={fieldState.invalid}
                                                        aria-describedby={fieldState.invalid ? "from-error" : undefined}
                                                    />
                                                    {fieldState.invalid && (
                                                        <FieldError id="from-error" errors={[fieldState.error]} />
                                                    )}
                                                </Field>
                                            )}
                                        />
                                        <Controller
                                            name="to"
                                            control={control}
                                            render={({ field, fieldState }) => (
                                                <Field data-invalid={fieldState.invalid}>
                                                    <FieldLabel
                                                        htmlFor="to"
                                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                    >
                                                        To
                                                    </FieldLabel>
                                                    <Input
                                                        noRing
                                                        {...field}
                                                        type="text"
                                                        id="to"
                                                        className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        placeholder="Bahi"
                                                        disabled={creatingBooking || updatingBooking}
                                                        aria-label="to"
                                                        aria-invalid={fieldState.invalid}
                                                        aria-describedby={fieldState.invalid ? "to-error" : undefined}
                                                    />
                                                    {fieldState.invalid && (
                                                        <FieldError id="to-error" errors={[fieldState.error]} />
                                                    )}
                                                </Field>
                                            )}
                                        />
                                    </div>
                                    <div className={cn("grid gap-4", mode === "add" ? "grid-cols-2" : "grid-cols-1")}>
                                        <Controller
                                            name="roomId"
                                            control={control}
                                            render={({ field, fieldState }) => (
                                                <Field data-invalid={fieldState.invalid}>
                                                    <FieldLabel
                                                        htmlFor="room-id"
                                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                    >
                                                        Room
                                                    </FieldLabel>
                                                    <Select
                                                        items={rooms}
                                                        name="room-id"
                                                        value={field.value}
                                                        onValueChange={field.onChange}
                                                        disabled={creatingBooking || updatingBooking || !!roomId}
                                                    >
                                                        <SelectTrigger
                                                            id="room-id-trigger"
                                                            aria-invalid={fieldState.invalid}
                                                            className="cursor-pointer w-full p-5 h-13 styled-shape rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        >
                                                            <SelectValue placeholder="Select room"/>
                                                        </SelectTrigger>
                                                        <SelectContent alignItemWithTrigger={false}>
                                                            {loadingRooms ? (
                                                                <SelectItem disabled value="loading">
                                                                    Loading...
                                                                </SelectItem>
                                                            ) : rooms?.length === 0 ? (
                                                                <SelectItem disabled value="none">
                                                                    No rooms found
                                                                </SelectItem>
                                                            ) : (
                                                                <SelectGroup>
                                                                    {rooms?.map((c) => (
                                                                        <SelectItem key={c.value} value={c.value} className="cursor-pointer">{c.label}</SelectItem>
                                                                    ))}
                                                                </SelectGroup>
                                                            )}
                                                        </SelectContent>
                                                    </Select>
                                                    {fieldState.invalid && (
                                                        <FieldError id="room-id-error" errors={[fieldState.error]} />
                                                    )}
                                                </Field>
                                            )}
                                        />
                                        {/* Add only. Status transitions go through the dedicated Check In /
                                            Check Out / Cancel actions, which also move the room and consume
                                            per-check-in supplies — an edit here would skip all of that. */}
                                        {mode === "add" && (
                                        <Controller
                                            name="status"
                                            control={control}
                                            render={({ field, fieldState }) => (
                                                <Field data-invalid={fieldState.invalid}>
                                                    <FieldLabel
                                                        htmlFor="status"
                                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                    >
                                                        Booking status
                                                    </FieldLabel>
                                                    <Select
                                                        items={BOOKING_STATUS}
                                                        name="status"
                                                        value={field.value}
                                                        onValueChange={field.onChange}
                                                        disabled={creatingBooking || updatingBooking}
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
                                                                {BOOKING_STATUS.map((c) => (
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
                                        )}
                                    </div>

                                    <Controller
                                        name="shiftId"
                                        control={control}
                                        render={({ field }) => (
                                            <Field>
                                                <FieldLabel
                                                    htmlFor="shift"
                                                    className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                >
                                                    Shift
                                                </FieldLabel>
                                                <Select
                                                    items={shifts.map((s) => ({ label: s.label ? `${s.name} · ${s.label}` : s.name, value: s.id }))}
                                                    name="shift"
                                                    value={field.value ?? ""}
                                                    onValueChange={field.onChange}
                                                    disabled={creatingBooking || updatingBooking}
                                                >
                                                    <SelectTrigger
                                                        id="shift-trigger"
                                                        className="cursor-pointer w-full p-5 h-13 styled-shape rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                    >
                                                        <SelectValue placeholder="Select the shift" />
                                                    </SelectTrigger>
                                                    <SelectContent alignItemWithTrigger={false}>
                                                        {shifts.length === 0 ? (
                                                            <SelectItem disabled value="none">No shifts yet — add them in Reception</SelectItem>
                                                        ) : (
                                                            <SelectGroup>
                                                                {shifts.map((s) => (
                                                                    <SelectItem key={s.id} value={s.id} className="cursor-pointer">
                                                                        {s.label ? `${s.name} · ${s.label}` : s.name}
                                                                    </SelectItem>
                                                                ))}
                                                            </SelectGroup>
                                                        )}
                                                    </SelectContent>
                                                </Select>
                                                {shiftId && (
                                                    resolvingReceptionist ? (
                                                        <p className="mt-1.5 text-xs text-muted-foreground">Checking the roster…</p>
                                                    ) : handledByStaffId && resolvedReceptionist ? (
                                                        <p className="mt-1.5 text-xs text-muted-foreground">
                                                            Handled by <span className="font-semibold text-foreground">{resolvedReceptionist.staffName}</span>
                                                        </p>
                                                    ) : (
                                                        <p className="mt-1.5 text-xs text-destructive">
                                                            No receptionist on this shift. Assign one in Reception first.
                                                        </p>
                                                    )
                                                )}
                                            </Field>
                                        )}
                                    />

                                    <div className="grid grid-cols-2 gap-4">
                                        <Controller
                                            name="checkIn"
                                            control={control}
                                            render={({ field, fieldState }) => (
                                                <Field data-invalid={fieldState.invalid}>
                                                    <FieldLabel
                                                        htmlFor="check-in"
                                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                    >
                                                        Check-in
                                                    </FieldLabel>
                                                    <Input
                                                        noRing
                                                        {...field}
                                                        type="date"
                                                        id="check-in"
                                                        className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        disabled={creatingBooking || updatingBooking}
                                                        aria-label="guest check-in"
                                                        aria-invalid={fieldState.invalid}
                                                        aria-describedby={fieldState.invalid ? "check-in-error" : undefined}
                                                    />
                                                    {fieldState.invalid && (
                                                        <FieldError id="check-in-error" errors={[fieldState.error]} />
                                                    )}
                                                </Field>
                                            )}
                                        />
                                        <Controller
                                            name="checkOut"
                                            control={control}
                                            render={({ field, fieldState }) => (
                                                <Field data-invalid={fieldState.invalid}>
                                                    <FieldLabel
                                                        htmlFor="check-out"
                                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                    >
                                                        Check-out
                                                    </FieldLabel>
                                                    <Input
                                                        noRing
                                                        {...field}
                                                        type="date"
                                                        id="check-out"
                                                        className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        disabled={creatingBooking || updatingBooking}
                                                        aria-label="guest check-out"
                                                        aria-invalid={fieldState.invalid}
                                                        aria-describedby={fieldState.invalid ? "check-out-error" : undefined}
                                                    />
                                                    {fieldState.invalid && (
                                                        <FieldError id="check-out-error" errors={[fieldState.error]} />
                                                    )}
                                                </Field>
                                            )}
                                        />
                                    </div>
                                    {conflictingBooking && (
                                        <p className="text-xs text-red-500 font-medium text-center">
                                            These dates overlap with {conflictingBooking.guestName}&apos;s reservation
                                        </p>
                                    )}
                                    <div className="grid grid-cols-2 gap-4">
                                        <Controller
                                            name="nights"
                                            control={control}
                                            render={({ field, fieldState }) => (
                                                <Field data-invalid={fieldState.invalid}>
                                                    <FieldLabel
                                                        htmlFor="nights"
                                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                    >
                                                        Nights
                                                    </FieldLabel>
                                                    <Input
                                                        noRing
                                                        readOnly
                                                        {...field}
                                                        type="number"
                                                        value={(field.value as number) ?? ""}
                                                        onChange={(e) => field.onChange(Number(e.target.value))}
                                                        id="nights"
                                                        className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        placeholder="Number of nights"
                                                        disabled={creatingBooking || updatingBooking}
                                                        aria-label="nights"
                                                        aria-invalid={fieldState.invalid}
                                                        aria-describedby={fieldState.invalid ? "nights-error" : undefined}
                                                    />
                                                    {fieldState.invalid && (
                                                        <FieldError id="nights-error" errors={[fieldState.error]} />
                                                    )}
                                                </Field>
                                            )}
                                        />
                                        <Controller
                                            name="amount"
                                            control={control}
                                            render={({ field, fieldState }) => (
                                                <Field data-invalid={fieldState.invalid}>
                                                    <FieldLabel
                                                        htmlFor="amount"
                                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                    >
                                                        Price
                                                    </FieldLabel>
                                                    <Input
                                                        noRing
                                                        readOnly
                                                        {...field}
                                                        value={(field.value as number) ?? ""}
                                                        onChange={(e) => field.onChange(Number(e.target.value))}
                                                        type="number"
                                                        id="amount"
                                                        className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        placeholder="amount per night"
                                                        disabled={creatingBooking || updatingBooking}
                                                        aria-label="amount"
                                                        aria-invalid={fieldState.invalid}
                                                        aria-describedby={fieldState.invalid ? "amount-error" : undefined}
                                                    />
                                                    {fieldState.invalid && (
                                                        <FieldError id="amount-error" errors={[fieldState.error]} />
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
                                    disabled={creatingBooking || updatingBooking || !isEmpty || !isOnline || !!conflictingBooking}
                                    className="styled-shape w-full py-5 mt-6 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] font-bold text-sm transition-colors shadow-md shadow-[#214079]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-95 active:translate-y-0.5 active:shadow-sm"
                                >
                                    {(creatingBooking || updatingBooking) ? <Spinner className="h-5 w-5"/> : mode === "edit" ? "Save changes" : "Create Booking"}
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
                        {mode === "edit" ? "Booking updated!" : "Booking created!"}
                    </h2>
                    <p className="text-muted-foreground mb-6">
                        {mode === "edit"
                            ? "The booking details have been updated."
                            : "The booking details have been recorded. You can close this dialog or add another one."}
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
export default BookingForm