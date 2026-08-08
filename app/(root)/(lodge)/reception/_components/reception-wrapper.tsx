'use client'

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Clock, Plus, Trash2 } from "lucide-react"
import {Can} from "@/lib/permissions/client"
import { useOrg } from "@/lib/context/org-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Skeleton } from "@/components/ui/skeleton"
import { Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem } from "@/components/ui/select"
import { getRoster, listReceptionists } from "@/lib/actions/lodge/reception/queries"
import { createShift, assignReceptionist, removeShift } from "@/lib/actions/lodge/reception/mutations"
import type { RosterEntry } from "@/lib/dal/lodge/reception"

// "HH:MM" (24-hour, from a native time input) → "6:00 AM".
const formatTimeLabel = (value: string) => {
    const [h = 0, m = 0] = value.split(":").map(Number)
    const period = h < 12 ? "AM" : "PM"
    const hour12 = h % 12 === 0 ? 12 : h % 12
    return `${hour12}:${m.toString().padStart(2, "0")} ${period}`
}

const ReceptionWrapper = () => {
    const { activeOrganization, isOrgLoading } = useOrg()
    const orgId = activeOrganization?.id
    const queryClient = useQueryClient()

    const { data: roster = [], isLoading: loadingRoster } = useQuery({
        queryKey: ["roster", orgId],
        queryFn: () => getRoster(),
        enabled: !!orgId,
    })
    const { data: receptionists = [], isLoading: loadingReceptionists } = useQuery({
        queryKey: ["receptionists", orgId],
        queryFn: () => listReceptionists(),
        enabled: !!orgId,
    })

    const rosterPending = isOrgLoading || loadingRoster
    const receptionistsPending = isOrgLoading || loadingReceptionists

    const [shiftName, setShiftName] = useState("")
    const [startTime, setStartTime] = useState("")
    const [endTime, setEndTime] = useState("")

    // Build the human label from the two pickers so it's always formatted the
    // same way ("6:00 AM – 6:00 PM"), regardless of how the user typed it. The
    // label is display-only; nothing parses it back, so free spacing is fine.
    const shiftLabel =
        startTime && endTime ? `${formatTimeLabel(startTime)} – ${formatTimeLabel(endTime)}` : null

    const rosterKey = ["roster", orgId] as const
    const refreshRoster = () => queryClient.invalidateQueries({ queryKey: rosterKey })

    const { mutate: addShift, isPending: addingShift } = useMutation({
        mutationFn: () => createShift({ name: shiftName, label: shiftLabel }),
        onSuccess: () => { setShiftName(""); setStartTime(""); setEndTime(""); refreshRoster(); toast.success("Shift added") },
        onError: (error) => toast.error(error.message),
    })

    const assignMutation = useMutation({
        mutationFn: (vars: { shiftId: string; staffId: string }) => assignReceptionist(vars.shiftId, vars.staffId),
        onMutate: async ({ shiftId, staffId }) => {
            toast.success("Roster updated")
            await queryClient.cancelQueries({ queryKey: rosterKey })
            const previous = queryClient.getQueryData<RosterEntry[]>(rosterKey)
            const staffName = receptionists.find((r) => r.id === staffId)?.name ?? null
            queryClient.setQueryData<RosterEntry[]>(rosterKey, (old) =>
                old?.map((entry) => (entry.shiftId === shiftId ? { ...entry, staffId, staffName } : entry)),
            )
            return { previous }
        },
        onError: (error, _vars, context) => {
            if (context?.previous) queryClient.setQueryData(rosterKey, context.previous)
            toast.error(error.message)
        },
        onSettled: () => refreshRoster(),
    })

    const deleteMutation = useMutation({
        mutationFn: (shiftId: string) => removeShift(shiftId),
        onMutate: async (shiftId) => {
            toast.success("Shift removed")
            await queryClient.cancelQueries({ queryKey: rosterKey })
            const previous = queryClient.getQueryData<RosterEntry[]>(rosterKey)
            queryClient.setQueryData<RosterEntry[]>(rosterKey, (old) =>
                old?.filter((entry) => entry.shiftId !== shiftId),
            )
            return { previous }
        },
        onError: (error, _shiftId, context) => {
            if (context?.previous) queryClient.setQueryData(rosterKey, context.previous)
            toast.error(error.message)
        },
        onSettled: () => refreshRoster(),
    })

    const receptionistItems = receptionists.map((r) => ({ label: r.name, value: r.id }))

    return (
        <div className="max-w-3xl">
            <div className="mb-6">
                <h1 className="text-xl font-bold text-foreground">Reception</h1>
                <p className="text-sm text-muted-foreground mt-1">
                    Set your shifts and who works each one. Bookings and receipts are attributed to the receptionist on the shift.
                </p>
            </div>

            {!receptionistsPending && receptionists.length === 0 && (
                <p className="mb-4 text-sm text-yellow-600">
                    Add front-desk receptionists in Team first — add a staff member and turn on &ldquo;Front-desk receptionist.&rdquo;
                </p>
            )}

            <div className="space-y-3">
                {rosterPending ? (
                    Array.from({ length: 3 }).map((_, i) => (
                        <div
                            key={i}
                            className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 styled-shape sm:flex-row sm:items-center"
                        >
                            <div className="flex min-w-0 flex-1 items-center gap-2.5">
                                <Skeleton className="h-9 w-9 shrink-0 rounded-lg" />
                                <div className="min-w-0 space-y-1.5">
                                    <Skeleton className="h-4 w-24" />
                                    <Skeleton className="h-3 w-32" />
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <Skeleton className="h-11 w-56 rounded-lg" />
                                <Skeleton className="h-8 w-8 rounded-lg" />
                            </div>
                        </div>
                    ))
                ) : roster.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No shifts yet. Add your first shift below.</p>
                ) : (
                    roster.map((entry) => {
                        const isAssigning = assignMutation.isPending && assignMutation.variables?.shiftId === entry.shiftId
                        const isDeleting = deleteMutation.isPending && deleteMutation.variables === entry.shiftId
                        const rowBusy = isAssigning || isDeleting

                        return (
                            <div
                                key={entry.shiftId}
                                className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 styled-shape sm:flex-row sm:items-center"
                            >
                                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#214079]/10 styled-shape">
                                        <Clock size={16} className="text-[#214079]" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="font-semibold text-foreground">{entry.shiftName}</p>
                                        {entry.shiftLabel && <p className="text-xs text-muted-foreground">{entry.shiftLabel}</p>}
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Can resource="reception" action="edit">
                                    <div className="relative">
                                        <Select
                                            items={receptionistItems}
                                            value={entry.staffId ?? ""}
                                            onValueChange={(value) => value && assignMutation.mutate({ shiftId: entry.shiftId, staffId: value })}
                                            disabled={receptionists.length === 0 || rowBusy}
                                        >
                                            <SelectTrigger className="w-56 cursor-pointer styled-shape rounded-lg border border-border bg-background p-4 text-sm">
                                                <SelectValue placeholder="Assign receptionist" />
                                            </SelectTrigger>
                                            <SelectContent alignItemWithTrigger={false} className="styled-shape rounded-lg">
                                                <SelectGroup>
                                                    {receptionists.map((r) => (
                                                        <SelectItem key={r.id} value={r.id} className="cursor-pointer">{r.name}</SelectItem>
                                                    ))}
                                                </SelectGroup>
                                            </SelectContent>
                                        </Select>
                                        {isAssigning && (
                                            <div className="pointer-events-none absolute inset-y-0 right-9 flex items-center">
                                                <Spinner className="h-4 w-4 text-muted-foreground" />
                                            </div>
                                        )}
                                    </div>
                                    <Button
                                        variant="ghost"
                                        size="icon-sm"
                                        onClick={() => deleteMutation.mutate(entry.shiftId)}
                                        disabled={rowBusy}
                                        aria-label={`Remove ${entry.shiftName} shift`}
                                    >
                                        {isDeleting ? <Spinner className="h-4 w-4" /> : <Trash2 size={16} className="text-destructive" />}
                                    </Button>
                                  </Can>
                                </div>
                            </div>
                        )
                    })
                )}
            </div>

            <div className="mt-6 rounded-lg border border-dashed border-border p-4 styled-shape">
                <p className="mb-3 text-sm font-semibold text-foreground">Add a shift</p>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                    <div className="flex flex-col gap-1.5 sm:w-40">
                        <label className="text-xs font-medium text-muted-foreground">Name</label>
                        <Input
                            noRing
                            value={shiftName}
                            onChange={(e) => setShiftName(e.target.value)}
                            placeholder="e.g. Day"
                            className="styled-shape rounded-lg border border-border bg-background p-5 text-sm"
                            aria-label="Shift name"
                        />
                    </div>
                    <div className="flex flex-1 gap-3">
                        <div className="flex flex-1 flex-col gap-1.5">
                            <label className="text-xs font-medium text-muted-foreground">Starts</label>
                            <Input
                                noRing
                                type="time"
                                value={startTime}
                                onChange={(e) => setStartTime(e.target.value)}
                                className="styled-shape rounded-lg border border-border bg-background p-5 text-sm"
                                aria-label="Shift start time"
                            />
                        </div>
                        <div className="flex flex-1 flex-col gap-1.5">
                            <label className="text-xs font-medium text-muted-foreground">Ends</label>
                            <Input
                                noRing
                                type="time"
                                value={endTime}
                                onChange={(e) => setEndTime(e.target.value)}
                                className="styled-shape rounded-lg border border-border bg-background p-5 text-sm"
                                aria-label="Shift end time"
                            />
                        </div>
                    </div>
                    <Can resource="reception" action="edit">
                        <Button
                            type="button"
                            onClick={() => addShift()}
                            disabled={!shiftName.trim() || addingShift}
                            className="flex items-center justify-center gap-2 bg-[#214079] px-5 py-5 text-white styled-shape rounded-lg font-bold text-sm hover:bg-[#1A3260] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                        >
                            {addingShift ? <Spinner className="h-5 w-5" /> : <><Plus size={16} /> Add</>}
                        </Button>
                    </Can>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                    Hours are optional. Pick a start and end and we&apos;ll format them for you.
                </p>
            </div>
        </div>
    )
}

export default ReceptionWrapper
