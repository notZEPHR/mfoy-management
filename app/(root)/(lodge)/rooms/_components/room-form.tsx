'use client'

import {Controller, useForm} from "react-hook-form";
import z from "zod";
import {RoomSchema} from "@/lib/form-schemas";
import {zodResolver} from "@hookform/resolvers/zod";
import {Field, FieldError, FieldGroup, FieldLabel, FieldSet} from "@/components/ui/field";
import {Input} from "@/components/ui/input";
import {Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem} from "@/components/ui/select";
import {Button} from "@/components/ui/button";
import {Spinner} from "@/components/ui/spinner";
import {ROOM_STATUS, ROOM_TYPES} from "@/constants/utils";

type RoomValues = z.input<typeof RoomSchema>

interface RoomFormProps {
    mode: "add" | "edit"
    defaultValues?: RoomValues
}

const RoomForm = ({ mode, defaultValues }: RoomFormProps) => {
    const { control, formState: {isSubmitting, isValid}, handleSubmit } = useForm<RoomValues>({
        resolver: zodResolver(RoomSchema),
        mode: "onTouched",
        defaultValues: defaultValues ?? {
            number: "",
            type: "",
            price: 0,
            status: "available"
        }
    })

    const onSubmit = (values: RoomValues) => {
        // values.id will be present when mode === "edit"
        console.log(values)
    }

    return (
        <div className="max-h-[70vh] overflow-y-auto px-1 py-1">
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
                                            className="w-full p-5 rounded-xl border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                            placeholder="e.g. 501"
                                            disabled={isSubmitting}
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
                                            disabled={isSubmitting}
                                        >
                                            <SelectTrigger
                                                id="type-trigger"
                                                aria-invalid={fieldState.invalid}
                                                className="cursor-pointer w-full p-5 h-13 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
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
                                            type="number"
                                            value={(field.value as number) ?? ""}
                                            onChange={(e) => field.onChange(Number(e.target.value))}
                                            id="price"
                                            className="w-full p-5 rounded-xl border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                            placeholder="e.g. 10,000"
                                            disabled={isSubmitting}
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
                                            Room
                                        </FieldLabel>
                                        <Select
                                            items={ROOM_STATUS}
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
export default RoomForm