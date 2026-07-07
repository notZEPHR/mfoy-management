"use client";

import { useState } from "react";
import { useForm, Controller, useFieldArray } from "react-hook-form";
import { toast } from "sonner";
import { Plus, X, Trash2 } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Field, FieldLabel } from "@/components/ui/field";
import {
    Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { CATEGORIES } from "@/constants/utils";
import { useOrg } from "@/lib/context/org-context";
import { useNetwork } from "@/components/providers/network-provider";
import {
    createProductType, updateProductType,
} from "@/lib/actions/hardware/product-types/mutations";
import {AnimatePresence, MotionDiv} from "@/app/(root)/_components/lazy-motion";
import SuccessAnimation from "@/app/(root)/_components/success-animation";
import {Roles} from "@/types/utils";

type AttrRow = { label: string; kind: "select" | "text"; options: string[] };
type FormValues = { id?: string; name: string; category: string; attributes: AttrRow[] };

interface Props {
    mode: "add" | "edit";
    defaultValues?: FormValues;
    onCompleteChange?: (completed: boolean) => void;
    onClose?: () => void;
}

const ProductTypeForm = ({ mode, defaultValues, onCompleteChange, onClose }: Props) => {
    const { activeOrganization, role } = useOrg();
    const { isOnline } = useNetwork();
    const orgId = activeOrganization?.id;
    const queryClient = useQueryClient();
    const [isComplete, setIsComplete] = useState<boolean>(false)

    const { control, handleSubmit, register, formState: { isValid }, reset } = useForm<FormValues>({
        mode: "onChange",
        defaultValues: defaultValues ?? { name: "", category: "bulk", attributes: [] },
    });

    const { fields, append, remove } = useFieldArray({ control, name: "attributes" });

    const invalidate = () => queryClient.invalidateQueries({ queryKey: ["product-types", orgId] });

    const { mutate: addType, isPending: addingType } = useMutation({
        mutationFn: (values: FormValues) => createProductType({ name: values.name, category: values.category, attributes: values.attributes }, role as Roles),
        onMutate: () => {
            const toastId = toast.loading("Adding product type...")
            return { toastId }
        },
        onSuccess: (_data, _values, context) => {
            toast.dismiss(context?.toastId);
            toast.success("Type created");
            invalidate();
            onClose?.();
        },
        onError: (error, _values, context) => {
            toast.dismiss(context?.toastId);
            toast.error(error.message || "Couldn't save type");
        },
    });

    const { mutate: updateType, isPending: updatingType } = useMutation({
        mutationFn: (values: FormValues) => updateProductType({ id: values.id!, name: values.name, category: values.category, attributes: values.attributes }, role as Roles),
        onMutate: () => {
            const toastId = toast.loading("Updating product type...")
            return { toastId }
        },
        onSuccess: (_data, _values, context) => {
            toast.dismiss(context?.toastId);
            toast.success("Type updated");
            invalidate();
            onClose?.();
        },
        onError: (error, _values, context) => {
            toast.dismiss(context?.toastId);
            toast.error(error.message || "Couldn't update type");
        },
    });

    const onSubmit = (values: FormValues) => {
        const cleaned = {
            ...values,
            attributes: values.attributes.filter((a) => a.label.trim().length > 0),
        };
        if (mode === "edit") return updateType(cleaned);
        addType(cleaned);
    };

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
                        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 max-h-[70vh] overflow-y-auto px-1">
                            <Field>
                                <FieldLabel htmlFor="type-name" className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider">Name</FieldLabel>
                                <Input
                                    id="type-name"
                                    noRing
                                    {...register("name", { required: true })}
                                    placeholder="e.g. Cement"
                                    disabled={addingType || updatingType}
                                    className="w-full p-5 styled-shape rounded-lg border border-border bg-background text-sm focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079]"
                                    aria-label="name"
                                />
                            </Field>

                            <Controller
                                name="category"
                                control={control}
                                rules={{ required: true }}
                                render={({ field }) => (
                                    <Field>
                                        <FieldLabel className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider">Category</FieldLabel>
                                        <Select disabled={addingType || updatingType} items={CATEGORIES} value={field.value} onValueChange={field.onChange}>
                                            <SelectTrigger className="cursor-pointer w-full p-5 h-13 styled-shape rounded-lg border border-border bg-background text-sm">
                                                <SelectValue placeholder="Select category" />
                                            </SelectTrigger>
                                            <SelectContent alignItemWithTrigger={false} className="styled-shape rounded-lg">
                                                <SelectGroup>
                                                    {CATEGORIES.map((c) => (
                                                        <SelectItem key={c.value} value={c.value} className="cursor-pointer">{c.label}</SelectItem>
                                                    ))}
                                                </SelectGroup>
                                            </SelectContent>
                                        </Select>
                                        <p className="text-[11px] text-muted-foreground mt-1.5">Items of this type inherit this category automatically.</p>
                                    </Field>
                                )}
                            />

                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <FieldLabel className="text-xs font-semibold text-foreground uppercase tracking-wider">Attributes</FieldLabel>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => append({ label: "", kind: "text", options: [] })}
                                        disabled={addingType || updatingType}
                                        className="flex items-center gap-1 px-2 py-1 text-xs text-[#214079] hover:text-[#3D5A8B] font-medium cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm"
                                    >
                                        <Plus size={12} /> Add attribute
                                    </Button>
                                </div>

                                {fields.length === 0 ? (
                                    <p className="text-xs text-muted-foreground py-2">No attributes. Add ones that distinguish products of this type — like weight or strength.</p>
                                ) : (
                                    <div className="space-y-3">
                                        {fields.map((row, i) => (
                                            <AttributeRow key={row.id} control={control} register={register} index={i} onRemove={() => remove(i)} />
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="flex justify-end pt-2">
                                <Button
                                    type="submit"
                                    disabled={addingType || updatingType || !isValid || !isOnline}
                                    className="w-full py-5 bg-[#214079] hover:bg-[#1A3260] text-white font-bold styled-shape rounded-lg text-sm cursor-pointer disabled:opacity-50 active:scale-95"
                                >
                                    {(addingType || updatingType) ? <Spinner className="h-5 w-5" /> : mode === "edit" ? "Save changes" : "Create type"}
                                </Button>
                            </div>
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
                        {mode === "edit" ? "Product type updated!" : "Product type added!"}
                    </h2>
                    <p className="text-muted-foreground mb-6">
                        {mode === "edit"
                            ? "The product type has been updated."
                            : "The product type has been recorded. You can close this dialog or add another one."}
                    </p>
                    {mode === "add" ? (
                        <Button
                            className="styled-shape rounded-lg bg-ring hover:bg-[#1A3260] text-white text-sm transition-colors shadow-sm active:scale-95 active:translate-y-0.5 active:shadow-sm cursor-pointer"
                            onClick={resetAll}
                        >
                            Add Another type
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
    );
};

// One attribute definition row: label + kind toggle + options (when select)
const AttributeRow = ({ control, index, onRemove }: any) => {
    const [optionInput, setOptionInput] = useState("");

    return (
        <Controller
            name={`attributes.${index}`}
            control={control}
            render={({ field }) => {
                const kind = field.value.kind as "select" | "text";
                const options: string[] = field.value.options ?? [];

                const addOption = () => {
                    const v = optionInput.trim();
                    if (!v || options.includes(v)) return;
                    field.onChange({ ...field.value, options: [...options, v] });
                    setOptionInput("");
                };
                const removeOption = (opt: string) =>
                    field.onChange({ ...field.value, options: options.filter((o) => o !== opt) });

                return (
                    <div className="border border-border styled-shape rounded-lg p-3 space-y-2.5">
                        <div className="flex items-center gap-2">
                            <Input
                                noRing
                                value={field.value.label}
                                onChange={(e) => field.onChange({ ...field.value, label: e.target.value })}
                                placeholder="Attribute label, e.g. Strength"
                                className="flex-1 p-4 styled-shape rounded-lg border border-border bg-background text-sm"
                                aria-label="attribute label"
                            />
                            <Select
                                value={kind}
                                onValueChange={(k) => field.onChange({ ...field.value, kind: k, options: k === "text" ? [] : options })}
                            >
                                <SelectTrigger className="cursor-pointer w-36 p-4 h-11 styled-shape rounded-lg border border-border bg-background text-sm">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent alignItemWithTrigger={false} className="styled-shape rounded-lg w-32">
                                    <SelectGroup>
                                        <SelectItem value="select" className="cursor-pointer">Choices</SelectItem>
                                        <SelectItem value="text" className="cursor-pointer">Free text</SelectItem>
                                    </SelectGroup>
                                </SelectContent>
                            </Select>
                            <Button type="button" onClick={onRemove} size="icon-sm" variant="ghost" title="Remove" className="text-red-500 cursor-pointer shrink-0">
                                <Trash2 size={13} />
                            </Button>
                        </div>

                        {kind === "select" && (
                            <div className="space-y-2">
                                <div className="flex flex-wrap gap-1.5">
                                    {options.map((opt) => (
                                        <span key={opt} className="inline-flex items-center gap-1 px-2 py-1 styled-shape rounded-lg bg-[#214079]/10 text-[#214079] text-xs">
                                            {opt}
                                            <button type="button" onClick={() => removeOption(opt)} className="cursor-pointer hover:text-red-500" aria-label={`Remove ${opt}`}>
                                                <X size={11} />
                                            </button>
                                        </span>
                                    ))}
                                </div>
                                <div className="flex gap-2">
                                    <Input
                                        noRing
                                        value={optionInput}
                                        onChange={(e) => setOptionInput(e.target.value)}
                                        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addOption(); } }}
                                        placeholder="Add a choice, e.g. 42.5N"
                                        className="flex-1 p-4 styled-shape rounded-lg border border-border bg-background text-sm"
                                        aria-label="strength input"
                                    />
                                    <Button type="button" variant="ghost" onClick={addOption} className="px-3 styled-shape rounded-lg border border-border text-xs font-medium cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm">
                                        Add
                                    </Button>
                                </div>
                                {options.length === 0 && (
                                    <p className="text-[11px] text-amber-600">Add at least one choice, or switch to free text.</p>
                                )}
                            </div>
                        )}
                    </div>
                );
            }}
        />
    );
};

export default ProductTypeForm;
