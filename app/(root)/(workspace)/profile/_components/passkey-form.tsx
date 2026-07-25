'use client'

import {useState} from "react";
import {Controller, useForm, useWatch} from "react-hook-form";
import z from "zod";
import {PasskeySchema} from "@/lib/form-schemas";
import {zodResolver} from "@hookform/resolvers/zod";
import {Field, FieldError, FieldGroup, FieldSet} from "@/components/ui/field";
import {Input} from "@/components/ui/input";
import {Button} from "@/components/ui/button";
import {Spinner} from "@/components/ui/spinner";
import {DialogFooter} from "@/components/ui/dialog";
import {Key, Plus, Trash2} from "lucide-react";
import { Passkey } from "@better-auth/passkey";
import {formatTimeAgo} from "@/lib/utils";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {useAuth} from "@/lib/context/auth-context";
import {
    AlertDialog, AlertDialogCancel, AlertDialogContent,
    AlertDialogDescription, AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger
} from "@/components/ui/alert-dialog";

type PasskeyValues = z.input<typeof PasskeySchema>

interface PasskeyFormProps {
    passkeys: Passkey[]
}
const PasskeyForm = ({ passkeys }: PasskeyFormProps) => {
    const {addUserPasskey, removeUserPasskey} = useAuth()
    const [isCreating, setIsCreating] = useState(false)
    const [deleteDialogOpen, setDeleteDialogOpen] = useState<string | null>(null)

    const {control, handleSubmit, reset} = useForm<PasskeyValues>({
        resolver: zodResolver(PasskeySchema),
        defaultValues: {name: ""}
    })

    const name = useWatch({ control, name: "name" });
    const isEmpty = !!name

    const queryClient = useQueryClient()
    const {mutate: addPasskey, isPending: addingPasskey} = useMutation({
        mutationKey: ["passkeys"],
        onMutate: () => {
            setIsCreating(false)
            const toastId = toast.loading("Creating passkey...")
            return {toastId}
        },
        mutationFn: async (name: string) => {
            const result = await addUserPasskey({name, authenticatorAttachment: "platform"})
            if (result.error) {
                throw new Error(result.error.message)
            }
            return result
        },
        onSuccess: (result, _values, context) => {
            toast.dismiss(context?.toastId)
            queryClient.setQueryData<Passkey[]>(["passkeys"], (old) =>
                result.data ? [...(old ?? []), result.data] : old ?? []
            )
            queryClient.invalidateQueries({queryKey: ["passkeys"]})
        },
        onError: (_error, _values, context) => {
            toast.dismiss(context?.toastId)
        }
    })

    const {mutate: removePasskey, isPending: removingPasskey, variables: removingId} = useMutation({
        mutationKey: ["passkeys"],
        mutationFn: (id: string) => removeUserPasskey({id}),
        onMutate: () => {
            setDeleteDialogOpen(null)
            const toastId = toast.loading("Deleting passkey...")
            return {toastId}
        },
        onSuccess: (_, id, context) => {
            toast.dismiss(context?.toastId)
            toast.success("Passkey deleted successfully!")
            queryClient.setQueryData<Passkey[]>(["passkeys"], (old) =>
                old?.filter((p) => p.id !== id) ?? []
            )
            queryClient.invalidateQueries({queryKey: ["passkeys"]})
        },
        onError: (_error, _values, context) => {
            toast.dismiss(context?.toastId)
        }
    })

    const onSubmit = (values: PasskeyValues) => {
        addPasskey(values.name)
    }

    const onDelete = (id: string) => {
        removePasskey(id)
    }

    return (
        <div className="flex flex-col gap-4">
            {(passkeys.length > 0 || addingPasskey) && (
                <div>
                    <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                        Your Passkeys
                    </p>
                    <div className="max-h-50 overflow-y-auto space-y-2 pr-1">
                        {addingPasskey && (
                            <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-3 opacity-50">
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted">
                                        <Key size={14} className="text-muted-foreground"/>
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-sm font-semibold text-foreground truncate">Creating passkey...</p>
                                    </div>
                                </div>
                                <Spinner className="h-4 w-4"/>
                            </div>
                        )}
                        {passkeys.map((passkey) => (
                            <div
                                key={passkey.id}
                                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-3"
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted">
                                        <Key size={14} className="text-muted-foreground"/>
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-sm font-semibold text-foreground truncate">
                                            {passkey.name}
                                        </p>
                                        <p className="text-[11px] text-muted-foreground">
                                            Created {formatTimeAgo(passkey.createdAt.toLocaleDateString("en-GB"))}
                                        </p>
                                    </div>
                                </div>
                                <AlertDialog
                                    open={deleteDialogOpen === passkey.id}
                                    onOpenChange={(open) => setDeleteDialogOpen(open ? passkey.id : null)}
                                >
                                    <AlertDialogTrigger render={
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-sm"
                                            disabled={removingPasskey}
                                            className="shrink-0 text-muted-foreground hover:text-destructive cursor-pointer styled-shape rounded-lg"
                                        >
                                            {removingPasskey && removingId === passkey.id ? <Spinner className="h-5 w-5"/> : <Trash2 size={14}/>}
                                        </Button>
                                    }/>
                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>Delete Passkey</AlertDialogTitle>
                                            <AlertDialogDescription>Are you sure you want to delete this passkey? This action cannot be undone</AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel
                                                className="styled-shape rounded-lg cursor-pointer"
                                            >
                                                Cancel
                                            </AlertDialogCancel>
                                            <Button
                                                className="bg-destructive text-white hover:bg-destructive/90 cursor-pointer styled-shape rounded-lg"
                                                onClick={() => onDelete(passkey.id)}
                                                disabled={removingPasskey}
                                            >
                                                Delete
                                            </Button>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Create form */}
            {isCreating && (
                <form onSubmit={handleSubmit(onSubmit)}>
                    <FieldGroup>
                        <FieldSet>
                            <Controller
                                name="name"
                                control={control}
                                render={({field, fieldState}) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <Input
                                            noRing
                                            {...field}
                                            type="text"
                                            id="name"
                                            className="w-full p-5 rounded-lg border border-border bg-card text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                            placeholder="e.g. Windows PC - Chrome"
                                            disabled={addingPasskey}
                                            autoFocus
                                            aria-label="passkey name"
                                            aria-invalid={fieldState.invalid}
                                            aria-describedby={
                                                fieldState.invalid
                                                    ? "name-error"
                                                    : undefined
                                            }
                                        />
                                        {fieldState.invalid && (
                                            <FieldError
                                                id="name-error"
                                                errors={[fieldState.error]}
                                            />
                                        )}
                                    </Field>
                                )}
                            />
                        </FieldSet>
                    </FieldGroup>
                    <div className="flex gap-2 mt-3">
                        <Button
                            disabled={addingPasskey}
                            type="button"
                            variant="outline"
                            className="flex-1 py-2.5 styled-shape rounded-lg cursor-pointer text-sm transition-all active:scale-95 active:translate-y-0.5 active:shadow-sm"
                            onClick={() => {
                                setIsCreating(false)
                                reset()
                            }}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={addingPasskey || !isEmpty}
                            className="flex-1 py-2.5 styled-shape rounded-lg bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] font-bold text-sm transition-colors shadow-md shadow-[#214079]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-95 active:translate-y-0.5 active:shadow-sm"
                        >
                            {addingPasskey ? <Spinner className="h-5 w-5"/> : "Save"}
                        </Button>
                    </div>
                </form>
            )}

            {/* Footer */}
            {(!isCreating && !addingPasskey) && (
                <DialogFooter className="sm:justify-between">
                    <Button
                        disabled={removingPasskey}
                        type="button"
                        onClick={() => setIsCreating(true)}
                        className="flex-1 py-5 styled-shape rounded-lg bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] font-bold text-sm transition-colors shadow-md shadow-[#214079]/20 cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm"
                    >
                        <Plus size={16}/>
                        Create Passkey
                    </Button>
                </DialogFooter>
            )}
        </div>
    )
}
export default PasskeyForm
