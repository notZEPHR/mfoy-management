'use client'

import {Controller, useForm, useWatch} from "react-hook-form";
import z from "zod";
import {AddLodgeItemSchema} from "@/lib/form-schemas";
import {zodResolver} from "@hookform/resolvers/zod";
import {Field, FieldError, FieldGroup, FieldLabel, FieldSet} from "@/components/ui/field";
import {Input} from "@/components/ui/input";
import {Button} from "@/components/ui/button";
import {Spinner} from "@/components/ui/spinner";
import { useState } from "react";
import {useNetwork} from "@/components/providers/network-provider";
import {useMutation, useQueryClient } from "@tanstack/react-query";
import {useOrg} from "@/lib/context/org-context";
import {REPLACE_EVERY_OPTIONS} from "@/constants/utils";
import { toast } from "sonner";
import SuccessAnimation from "@/app/(root)/_components/success-animation";
import {AnimatePresence, MotionDiv} from "@/app/(root)/_components/lazy-motion";
import {addItem, updateItem} from "@/lib/actions/lodge/items/mutations";
import {Switch} from "@/components/ui/switch";
import {Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select";
import {Roles} from "@/types/utils";

export type LodgeItemValues = z.input<typeof AddLodgeItemSchema>

interface LodgeItemProps {
    mode: "add" | "edit"
    defaultValues?: LodgeItemValues
    onCompleteChange?: (isComplete: boolean) => void
    onClose?: () => void
}

const DAYS_PER_MONTH = 30

const daysToMonths = (days: number | null | undefined) =>
    days ? Math.round(days / DAYS_PER_MONTH) : null

const toDateInput = (value: Date | string | null | undefined) => {
    if (!value) return ""
    const d = value instanceof Date ? value : new Date(value)
    return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10)
}

const LodgeItem = ({ mode, defaultValues, onCompleteChange, onClose }: LodgeItemProps) => {
    const {isOnline} = useNetwork()
    const {activeOrganization, role} = useOrg()
    const [isComplete, setIsComplete] = useState(false)
    const [lowStockOn, setLowStockOn] = useState(defaultValues?.reorderThreshold != null)
    const [rotationOn, setRotationOn] = useState(defaultValues?.replaceEveryDays != null)
    const [perCheckInOn, setPerCheckInOn] = useState(defaultValues?.perCheckInUnits != null)

    const orgId = activeOrganization?.id;

    const { control, handleSubmit, setValue, reset } = useForm<LodgeItemValues>({
        resolver: zodResolver(AddLodgeItemSchema),
        defaultValues: defaultValues ?? {
            name: "",
            units: 0,
            reorderThreshold: null,
            replaceEveryDays: null,
            lastReplacedAt: null,
            perCheckInUnits: null,
        }
    })

    const name = useWatch({ control, name: "name" });
    const units = useWatch({ control, name: "units" });

    const isEmpty = !!(name && units);

    const months = REPLACE_EVERY_OPTIONS
    const queryClient = useQueryClient()
    const { mutate: addItemMutation, isPending: addingItem } = useMutation({
        mutationKey: ["add-items", orgId],
        mutationFn: (values: LodgeItemValues) => addItem(values, role as Roles),
        onMutate: () => {
            const toastId = toast.loading("Adding item...")
            return { toastId }
        },
        onSuccess: (_data, _values, context) => {
            toast.dismiss(context?.toastId)
            setIsComplete(true);
            onCompleteChange?.(true)
            toast.success("Item added successfully")
            queryClient.invalidateQueries({ queryKey: ["items", orgId] })
            queryClient.invalidateQueries({ queryKey: ["activities", orgId] })
        },
        onError: (error, _values, context) => {
            toast.dismiss(context?.toastId)
            toast.error(error.message || "Failed to add item")
        }
    })

    const {mutate: updateItemMutation, isPending: updatingItem} = useMutation({
        mutationKey: ['update-item', orgId],
        mutationFn: (values: LodgeItemValues) => updateItem(values, role as Roles),
        onMutate: () => {
            const toastId = toast.loading("Updating item...")
            return { toastId }
        },
        onSuccess: (_data, _values, context) => {
            toast.dismiss(context?.toastId)
            setIsComplete(true);
            onCompleteChange?.(true)
            toast.success("Item updated successfully")
            queryClient.invalidateQueries({ queryKey: ["items", orgId] })
            queryClient.invalidateQueries({ queryKey: ["activities", orgId] })
        },
        onError: (error, _values, context) => {
            toast.dismiss(context?.toastId)
            toast.error(error.message || "Failed to update item")
        }
    })

    const onSubmit = (values: LodgeItemValues) => {
        const payload: LodgeItemValues = {
            ...values,
            reorderThreshold: lowStockOn ? values.reorderThreshold : null,
            replaceEveryDays: rotationOn ? values.replaceEveryDays : null,
            lastReplacedAt: rotationOn ? values.lastReplacedAt : null,
            perCheckInUnits: perCheckInOn ? values.perCheckInUnits : null,
        }

        if (mode === "edit") return updateItemMutation(payload)
        addItemMutation(payload)
    }

    const handleLowStockToggle = (on: boolean) => {
        setLowStockOn(on)
        if (!on) setValue("reorderThreshold", null, { shouldValidate: true })
        else if (defaultValues?.reorderThreshold == null) setValue("reorderThreshold", 0, { shouldValidate: true })
    }
    const handleRotationToggle = (on: boolean) => {
        setRotationOn(on)
        if (!on) {
            setValue("replaceEveryDays", null, { shouldValidate: true })
            setValue("lastReplacedAt", null, { shouldValidate: true })
        } else if (defaultValues?.replaceEveryDays == null) {
            setValue("replaceEveryDays", 6 * DAYS_PER_MONTH, { shouldValidate: true })
        }
    }
    const handlePerCheckInToggle = (on: boolean) => {
        setPerCheckInOn(on)
        if (!on) setValue("perCheckInUnits", null, { shouldValidate: true })
        else if (defaultValues?.perCheckInUnits == null) setValue("perCheckInUnits", 1, { shouldValidate: true })
    }

    const resetAll = () => {
        setIsComplete(false);
        onCompleteChange?.(false)
        setLowStockOn(defaultValues?.reorderThreshold != null)
        setRotationOn(defaultValues?.replaceEveryDays != null)
        setPerCheckInOn(defaultValues?.perCheckInUnits != null)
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
                                            name="name"
                                            control={control}
                                            render={({ field, fieldState }) => (
                                                <Field data-invalid={fieldState.invalid}>
                                                    <FieldLabel
                                                        htmlFor="name"
                                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                    >
                                                        Item name
                                                    </FieldLabel>
                                                    <Input
                                                        noRing
                                                        {...field}
                                                        type="text"
                                                        id="name"
                                                        className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        placeholder="e.g. Bed sheets"
                                                        disabled={addingItem || updatingItem}
                                                        aria-label="item name"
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
                                            name="units"
                                            control={control}
                                            render={({ field, fieldState }) => (
                                                <Field data-invalid={fieldState.invalid}>
                                                    <FieldLabel
                                                        htmlFor="units"
                                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                    >
                                                        Units
                                                    </FieldLabel>
                                                    <Input
                                                        noRing
                                                        {...field}
                                                        type="number"
                                                        value={field.value}
                                                        onChange={(e) => field.onChange(Number(e.target.value))}
                                                        id="units"
                                                        className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        disabled={addingItem || updatingItem}
                                                        aria-label="units"
                                                        aria-invalid={fieldState.invalid}
                                                        aria-describedby={fieldState.invalid ? "units-error" : undefined}
                                                    />
                                                    {fieldState.invalid && (
                                                        <FieldError id="units-error" errors={[fieldState.error]} />
                                                    )}
                                                </Field>
                                            )}
                                        />
                                    </div>
                                </FieldSet>

                                <FieldSet>
                                    <p className="text-xs font-semibold text-foreground mb-1 uppercase tracking-wider">
                                        Reminders
                                    </p>
                                    <p className="text-xs text-muted-foreground mb-4">
                                        Optional. Get notified when this item runs low or is due for replacement.
                                    </p>

                                    <div className="flex items-center justify-between py-2">
                                        <div className="pr-4">
                                            <p className="text-sm font-medium text-foreground">Remind me when stock is low</p>
                                            <p className="text-xs text-muted-foreground">For consumables like soap.</p>
                                        </div>
                                        <div className="w-11 shrink-0">
                                            <Switch
                                                checked={lowStockOn}
                                                onCheckedChange={handleLowStockToggle}
                                                disabled={addingItem || updatingItem}
                                                aria-label="toggle low stock reminder"
                                            />
                                        </div>
                                    </div>
                                    {lowStockOn && (
                                        <Controller
                                            name="reorderThreshold"
                                            control={control}
                                            render={({ field, fieldState }) => (
                                                <Field data-invalid={fieldState.invalid} className="pl-1 pb-2">
                                                    <FieldLabel
                                                        htmlFor="reorderThreshold"
                                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                    >
                                                        Remind me at or below (units)
                                                    </FieldLabel>
                                                    <Input
                                                        noRing
                                                        type="number"
                                                        id="reorderThreshold"
                                                        value={field.value ?? ""}
                                                        onChange={(e) => field.onChange(e.target.value === "" ? null : Number(e.target.value))}
                                                        className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        placeholder="e.g. 5"
                                                        disabled={addingItem || updatingItem}
                                                        aria-label="item threshold"
                                                        aria-invalid={fieldState.invalid}
                                                    />
                                                    {fieldState.invalid && (
                                                        <FieldError errors={[fieldState.error]} />
                                                    )}
                                                </Field>
                                            )}
                                        />
                                    )}
                                    <div className="flex items-center justify-between py-2 mt-2">
                                        <div className="pr-4">
                                            <p className="text-sm font-medium text-foreground">Give out on each check-in</p>
                                            <p className="text-xs text-muted-foreground">Deducts from stock every time a guest checks in.</p>
                                        </div>
                                        <div className="w-11 shrink-0">
                                            <Switch
                                                checked={perCheckInOn}
                                                onCheckedChange={handlePerCheckInToggle}
                                                disabled={addingItem || updatingItem}
                                                aria-label="toggle per check-in consumption"
                                            />
                                        </div>
                                    </div>
                                    {perCheckInOn && (
                                        <Controller
                                            name="perCheckInUnits"
                                            control={control}
                                            render={({ field, fieldState }) => (
                                                <Field data-invalid={fieldState.invalid} className="pl-1 pb-2">
                                                    <FieldLabel
                                                        htmlFor="perCheckInUnits"
                                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                    >
                                                        Units per check-in
                                                    </FieldLabel>
                                                    <Input
                                                        noRing
                                                        type="number"
                                                        min={1}
                                                        id="perCheckInUnits"
                                                        value={field.value ?? ""}
                                                        onChange={(e) => field.onChange(e.target.value === "" ? null : Number(e.target.value))}
                                                        className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        placeholder="e.g. 1"
                                                        disabled={addingItem || updatingItem}
                                                        aria-label="units per check-in"
                                                        aria-invalid={fieldState.invalid}
                                                    />
                                                    {fieldState.invalid && (
                                                        <FieldError errors={[fieldState.error]} />
                                                    )}
                                                </Field>
                                            )}
                                        />
                                    )}
                                    <div className="flex items-center justify-between py-2 mt-2">
                                        <div className="pr-4">
                                            <p className="text-sm font-medium text-foreground">Remind me to replace periodically</p>
                                            <p className="text-xs text-muted-foreground">For items like sheets and towels.</p>
                                        </div>
                                        <div className="w-11 shrink-0">
                                            <Switch
                                                checked={rotationOn}
                                                onCheckedChange={handleRotationToggle}
                                                disabled={addingItem || updatingItem}
                                                aria-label="toggle replacement reminder"
                                            />
                                        </div>
                                    </div>
                                    {rotationOn && (
                                        <div className="grid grid-cols-2 gap-4 pl-1 pb-2">
                                            <Controller
                                                name="replaceEveryDays"
                                                control={control}
                                                render={({ field, fieldState }) => (
                                                    <Field data-invalid={fieldState.invalid}>
                                                        <FieldLabel
                                                            htmlFor="replaceEveryDays"
                                                            className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                        >
                                                            Replace every
                                                        </FieldLabel>
                                                        <Select
                                                            items={months}
                                                            name="replace-every-days"
                                                            value={daysToMonths(field.value) ?? 6}
                                                            onValueChange={field.onChange}
                                                            disabled={addingItem || updatingItem}
                                                        >
                                                            <SelectTrigger
                                                                id="replace-every-days-trigger"
                                                                aria-invalid={fieldState.invalid}
                                                                className="cursor-pointer w-full p-5 h-13 styled-shape rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                            >
                                                                <SelectValue placeholder="Select month"/>
                                                            </SelectTrigger>
                                                            <SelectContent alignItemWithTrigger={false}>
                                                                <SelectGroup>
                                                                    {months.map((c) => (
                                                                        <SelectItem key={c.value} value={c.value} className="cursor-pointer">{c.label}</SelectItem>
                                                                    ))}
                                                                </SelectGroup>
                                                            </SelectContent>
                                                        </Select>
                                                        {fieldState.invalid && (
                                                            <FieldError errors={[fieldState.error]} />
                                                        )}
                                                    </Field>
                                                )}
                                            />
                                            <Controller
                                                name="lastReplacedAt"
                                                control={control}
                                                render={({ field, fieldState }) => (
                                                    <Field data-invalid={fieldState.invalid}>
                                                        <FieldLabel
                                                            htmlFor="lastReplacedAt"
                                                            className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                        >
                                                            Last replaced
                                                        </FieldLabel>
                                                        <Input
                                                            noRing
                                                            type="date"
                                                            id="lastReplacedAt"
                                                            value={toDateInput(field.value as Date | string | null)}
                                                            onChange={(e) => field.onChange(e.target.value === "" ? null : e.target.value)}
                                                            max={toDateInput(new Date())}
                                                            className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                            disabled={addingItem || updatingItem}
                                                            aria-label="last replaced date"
                                                            aria-invalid={fieldState.invalid}
                                                        />
                                                        <p className="text-[11px] text-muted-foreground mt-1">
                                                            Leave blank to start the cycle today.
                                                        </p>
                                                        {fieldState.invalid && (
                                                            <FieldError errors={[fieldState.error]} />
                                                        )}
                                                    </Field>
                                                )}
                                            />
                                        </div>
                                    )}
                                </FieldSet>
                            </FieldGroup>
                            <Field className="flex flex-col items-end gap-3 pt-4">
                                <Button
                                    type="submit"
                                    disabled={addingItem || updatingItem || !isEmpty || !isOnline}
                                    className="styled-shape w-full py-5 mt-6 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] font-bold text-sm transition-colors shadow-md shadow-[#214079]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-95 active:translate-y-0.5 active:shadow-sm"
                                >
                                    {(addingItem || updatingItem) ? <Spinner className="h-5 w-5"/> : mode === "edit" ? "Save changes" : "Add Item"}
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
                        {mode === "edit" ? "Item updated!" : "Item created!"}
                    </h2>
                    <p className="text-muted-foreground mb-6">
                        {mode === "edit"
                            ? "The lodge item details have been updated."
                            : "The lodge item details have been recorded. You can close this dialog or add another one."}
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
export default LodgeItem