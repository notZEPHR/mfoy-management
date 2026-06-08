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
import {BOOKING_STATUS, PAYMENT_METHODS, ROOMS} from "@/constants/utils";
import { useEffect } from "react";

type BookingValues = z.input<typeof BookingSchema>

interface BookingFormProps {
    mode: "add" | "edit"
    defaultValues?: BookingValues
}

const BookingForm = ({ mode, defaultValues }: BookingFormProps) => {
    const { control, formState: {isSubmitting, isValid}, handleSubmit, setValue } = useForm<BookingValues>({
        resolver: zodResolver(BookingSchema),
        mode: "onTouched",
        defaultValues: defaultValues ?? {
            name: "",
            phone: "",
            from: "",
            to: "",
            room: "",
            status: "",
            checkIn: "",
            checkOut: "",
            method: "",
            amount: "",
            nights: "",
        }
    })

    const rooms = ROOMS.map((room) => {
        return {label: `Room ${room.number}`, value: room.id}
    })

    const room = useWatch({control, name: "room"})
    const checkIn = useWatch({control, name: "checkIn"})
    const checkOut = useWatch({control, name: "checkOut"})

    const getRoomPrice = (roomId: string) => {
        const room = ROOMS.find((room) => room.id === roomId)
        return room ? room.price : 0
    }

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
    }, [room, checkIn, checkOut, setValue])

    const onSubmit = (values: BookingValues) => {
        // values.id will be present when mode === "edit"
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
                                        Guest Name
                                    </FieldLabel>
                                    <Input
                                        noRing
                                        {...field}
                                        type="text"
                                        id="name"
                                        className="w-full p-5 rounded-xl border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                        placeholder="Somoye Ligombela"
                                        disabled={isSubmitting}
                                        aria-label="guest name"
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
                                            className="w-full p-5 rounded-xl border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                            placeholder="0712345678"
                                            disabled={isSubmitting}
                                            aria-label="guest phone"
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
                                name="method"
                                control={control}
                                render={({ field, fieldState }) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel
                                            htmlFor="method"
                                            className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                        >
                                            Payment method
                                        </FieldLabel>
                                        <Select
                                            items={PAYMENT_METHODS}
                                            name="method"
                                            value={field.value}
                                            onValueChange={field.onChange}
                                            disabled={isSubmitting}
                                        >
                                            <SelectTrigger
                                                id="method-trigger"
                                                aria-invalid={fieldState.invalid}
                                                className="cursor-pointer w-full p-5 h-13 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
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
                                            <FieldError id="method-error" errors={[fieldState.error]} />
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
                                            className="w-full p-5 rounded-xl border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                            placeholder="Dar es salaam"
                                            disabled={isSubmitting}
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
                                            className="w-full p-5 rounded-xl border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                            placeholder="Bahi"
                                            disabled={isSubmitting}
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
                        <div className="grid grid-cols-2 gap-4">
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
                                            disabled={isSubmitting}
                                        >
                                            <SelectTrigger
                                                id="status-trigger"
                                                aria-invalid={fieldState.invalid}
                                                className="cursor-pointer w-full p-5 h-13 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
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
                            <Controller
                                name="room"
                                control={control}
                                render={({ field, fieldState }) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel
                                            htmlFor="room"
                                            className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                        >
                                            Room
                                        </FieldLabel>
                                        <Select
                                            items={rooms}
                                            name="room"
                                            value={field.value}
                                            onValueChange={field.onChange}
                                            disabled={isSubmitting}
                                        >
                                            <SelectTrigger
                                                id="room-trigger"
                                                aria-invalid={fieldState.invalid}
                                                className="cursor-pointer w-full p-5 h-13 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                            >
                                                <SelectValue placeholder="Select room"/>
                                            </SelectTrigger>
                                            <SelectContent alignItemWithTrigger={false}>
                                                <SelectGroup>
                                                    {rooms.map((c) => (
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
                                            className="w-full p-5 rounded-xl border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                            disabled={isSubmitting}
                                            aria-label="guuest check-in"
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
                                            className="w-full p-5 rounded-xl border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                            disabled={isSubmitting}
                                            aria-label="guuest check-out"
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
                                            Price
                                        </FieldLabel>
                                        <Input
                                            noRing
                                            readOnly
                                            {...field}
                                            type="number"
                                            value={(field.value as number) ?? ""}
                                            onChange={(e) => field.onChange(Number(e.target.value))}
                                            id="nights"
                                            className="w-full p-5 rounded-xl border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                            placeholder="e.g. 2"
                                            disabled={isSubmitting}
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
                                            className="w-full p-5 rounded-xl border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                            placeholder="amount per night"
                                            disabled={isSubmitting}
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
                <Field>
                    <Button
                        type="submit"
                        disabled={isSubmitting || !isValid}
                        className="w-full py-3 mt-6 bg-[#C4A84C] hover:bg-[#B89840] text-[#1A1815] font-bold text-sm transition-colors shadow-md shadow-[#C4A84C]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none"
                    >
                        {isSubmitting ? <Spinner className="h-5 w-5"/> : mode === "edit" ? "Save changes" : "Create Booking"}
                    </Button>
                </Field>
            </form>
        </div>
    )
}
export default BookingForm