'use client'

import {Can} from "@/lib/permissions/client";
import {useState} from "react";
import {capitalizeFirstLetter, formatCurrency, formatDate, formatTimeAgo, roomGradientColor} from "@/lib/utils";
import {Calendar, Wrench, CircleCheckBig , Edit2, Pencil, ChevronRight, FileText, Trash2} from "lucide-react";
import RoomStatusBadge from "@/app/(root)/(lodge)/rooms/_components/room-status-badge";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger
} from "@/components/ui/dialog";
import {Button} from "@/components/ui/button";
import BookingForm from "@/app/(root)/(lodge)/bookings/_components/booking-form";
import MaintenanceForm from "./maintenance-form";
import {Room} from "@/types/utils";
import RoomForm from "./room-form";
import {deleteRoom, resolveMaintenance} from "@/lib/actions/lodge/rooms/mutations";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {useNetwork} from "@/components/providers/network-provider";
import {Spinner} from "@/components/ui/spinner";
import {useOrg} from "@/lib/context/org-context";
import {
    AlertDialog, AlertDialogCancel,
    AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger
} from "@/components/ui/alert-dialog";

interface RoomCardProps {
    filtered: Room[]
}

const RoomCard = ({ filtered }: RoomCardProps) => {
    const [editRoomId, setEditRoomId] = useState<string | null>(null);
    const [bookingRoomId, setBookingRoomId] = useState<string | null>(null);
    const [bookingCompleteRoomId, setBookingCompleteRoomId] = useState<string | null>(null);
    const [editFormCompleteRoomId, setEditFormCompleteRoomId] = useState<string | null>(null)
    const [maintenanceFormRoomId, setMaintenanceFormRoomId] = useState<string | null>(null);
    const [maintenanceLogRoomId, setMaintenanceLogRoomId] = useState<string | null>(null);
    const [deleteRoomId, setDeleteRoomId] = useState<string | null>(null)
    const {isOnline} = useNetwork()
    const {activeOrganization} = useOrg()
    const orgId = activeOrganization?.id

    const queryClient = useQueryClient()
    const {mutate, isPending} = useMutation({
        mutationKey: ['resolve-maintenance'],
        mutationFn: ({ roomId, logId }: { roomId: string, logId?: string }) => resolveMaintenance(roomId, logId),
        onMutate: () => {
            const toastId = toast.loading("Resolving maintenance...")
            return { toastId }
        },
        onSuccess: (_data, _values, context) => {
            toast.dismiss(context?.toastId)
            setMaintenanceLogRoomId(null)
            toast.success('Maintenance log resolved')
            queryClient.invalidateQueries({ queryKey: ['rooms', orgId] })
            queryClient.invalidateQueries({ queryKey: ['activities', orgId] })
        },
        onError: (_error, _values, context) => {
            toast.dismiss(context?.toastId)
        }
    })

    const {mutate: removeRoom, isPending: removingRoom} = useMutation({
        mutationKey: ['remove-room'],
        mutationFn: (roomId: string) => deleteRoom(roomId),
        onMutate: () => {
            const toastId = toast.loading("Deleting room...")
            return { toastId }
        },
        onSuccess: (_data, _values, context) => {
            toast.dismiss(context?.toastId)
            setDeleteRoomId(null)
            toast.success('Room deleted')
            queryClient.invalidateQueries({ queryKey: ['rooms', orgId] })
            queryClient.invalidateQueries({ queryKey: ['activities', orgId] })
        },
        onError: (_error, _values, context) => {
            toast.dismiss(context?.toastId)
        }
    })

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((room) => (
                <div key={room.id} className="bg-card shadow-md styled-shape rounded-lg overflow-hidden hover:shadow-xl transition-all duration-200 group">
                    <div className="relative h-40 overflow-hidden" style={{ background: `linear-gradient(135deg, ${roomGradientColor(room.status)}22 0%, ${roomGradientColor(room.status)}08 60%, transparent 100%)` }}>
                            <span
                                className="absolute -bottom-3 right-5 font-bebas select-none pointer-events-none text-foreground"
                                style={{ fontSize: "140px", lineHeight: 1, opacity: 0.07, letterSpacing: "-2px" }}
                            >
                                {room.number}
                            </span>
                        <div className="absolute top-2.5 right-2.5"><RoomStatusBadge status={room.status} /></div>
                        <div className="absolute inset-0 right-0.5 flex items-center justify-center">
                                <span className="font-bebas text-foreground/50 tracking-wide" style={{ fontSize: "48px", lineHeight: 1 }}>
                                    {room.number}
                                </span>
                        </div>
                    </div>
                    <div className="flex flex-col justify-between p-4">
                        <div>
                            <div className="flex items-start justify-between mb-2.5">
                                <div>
                                    <p className="text-sm font-bold text-foreground leading-tight">{capitalizeFirstLetter(room.type)}</p>
                                </div>
                                <p className="text-sm font-bold text-[#214079] shrink-0">{formatCurrency(room.price)}<span className="text-[10px] text-muted-foreground font-normal">/night</span></p>
                            </div>
                            {room.status === "occupied" && room.currentBooking?.guestName && (
                                <div className="bg-[#214079]/8 border border-[#214079]/15 styled-shape rounded-lg p-2.5 mb-2.5">
                                    <p className="text-xs font-semibold text-foreground">{room.currentBooking.guestName}</p>
                                    <p className="text-[10px] text-muted-foreground">{formatDate(room.currentBooking.checkIn)} → {formatDate(room.currentBooking.checkOut)}</p>
                                </div>
                            )}
                            {room.status === "maintenance" && (
                                <Dialog
                                    open={maintenanceLogRoomId === room.id}
                                    onOpenChange={(open) => setMaintenanceLogRoomId(open ? room.id : null)}
                                >
                                    <DialogTrigger
                                        render={
                                            <Button
                                                variant="ghost"
                                                className="w-full h-auto bg-amber-500/8 border border-amber-500/15 styled-shape rounded-lg shadow-md p-3 flex items-center justify-between gap-2 mb-2.5 hover:bg-amber-500/14 transition-colors cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm text-left"
                                            >
                                                <div className="flex items-center gap-2.5 min-w-0">
                                                    <div className="w-7 h-7 rounded-md bg-amber-500/15 flex items-center justify-center shrink-0">
                                                        <Wrench size={12} className="text-amber-600" />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="text-[11px] font-semibold text-amber-700 leading-tight truncate">
                                                            {room.currentMaintenance
                                                                ? `${capitalizeFirstLetter(room.currentMaintenance.type)} maintenance`
                                                                : "Under maintenance"}
                                                        </p>
                                                        {room.currentMaintenance && (
                                                            <p className="text-[10px] text-amber-600/70">
                                                                Logged {formatTimeAgo(room.currentMaintenance.createdAt)}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                                <ChevronRight size={14} className="text-amber-500 shrink-0" />
                                            </Button>
                                        }
                                    />
                                    <DialogContent className="styled-shape rounded-lg">
                                        <DialogHeader className="flex flex-row gap-3 pt-3">
                                            <div className="w-10 h-10 bg-[#214079]/15 styled-shape rounded-lg flex items-center justify-center">
                                                <Wrench size={18} className="text-[#214079]" />
                                            </div>
                                            <div className="leading-2">
                                                <DialogTitle>Maintenance Log</DialogTitle>
                                                <DialogDescription>Room {room.number} — {room.type}</DialogDescription>
                                            </div>
                                        </DialogHeader>

                                        {room.currentMaintenance ? (
                                            <div className="space-y-4">
                                                <div className="grid grid-cols-2 gap-3 bg-muted/40 styled-shape rounded-lg p-3">
                                                    <div>
                                                        <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-0.5">Type</p>
                                                        <p className="text-sm font-semibold text-foreground">{capitalizeFirstLetter(room.currentMaintenance.type)}</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-0.5">Logged</p>
                                                        <p className="text-sm font-semibold text-foreground">{formatTimeAgo(room.currentMaintenance.createdAt)}</p>
                                                    </div>
                                                    <div className="col-span-2">
                                                        <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-0.5">Logged by</p>
                                                        <p className="text-sm font-semibold text-foreground">{room.currentMaintenance.loggedBy ?? "Unknown"}</p>
                                                    </div>
                                                </div>

                                                {room.currentMaintenance.note && (
                                                    <div>
                                                        <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-1.5 flex items-center gap-1.5">
                                                            <FileText size={11} /> Note
                                                        </p>
                                                        <p className="text-sm text-foreground bg-muted/40 styled-shape rounded-lg p-3 leading-relaxed">
                                                            {room.currentMaintenance.note}
                                                        </p>
                                                    </div>
                                                )}

                                                <Can resource="rooms" action="edit">
                                                    <Button
                                                        disabled={!isOnline || isPending}
                                                        onClick={() => mutate({ roomId: room.id, logId: room.currentMaintenance?.id })}
                                                        className="w-full py-5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 border border-emerald-500/20 styled-shape rounded-lg text-sm font-bold transition-colors cursor-pointer disabled:opacity-50"
                                                    >
                                                        {isPending ? <Spinner className="h-4 w-4" /> : (
                                                            <><CircleCheckBig size={14} className="mr-1.5" /> Mark as resolved</>
                                                        )}
                                                    </Button>
                                                </Can>
                                            </div>
                                        ) : (
                                            <p className="text-sm text-muted-foreground text-center py-6">No maintenance details available</p>
                                        )}
                                    </DialogContent>
                                </Dialog>
                            )}
                        </div>
                        <div className="flex flex-col gap-3">
                            {room.status === "available" && (
                                <Dialog
                                    open={bookingRoomId === room.id}
                                    onOpenChange={(open) => {
                                        setBookingRoomId(open ? room.id : null)
                                        setBookingCompleteRoomId(null)
                                    }}
                                >
                                    <Can resource="bookings" action="create">
                                        <DialogTrigger
                                            render={
                                                <Button className="w-full p-6.5 text-xs font-bold shadow-md bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 styled-shape rounded-lg transition-colors border border-emerald-500/15 cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm">
                                                    Assign
                                                </Button>
                                            }
                                        />
                                    </Can>
                                    <DialogContent className="styled-shape rounded-lg">
                                        {bookingCompleteRoomId !== room.id && (
                                            <DialogHeader className="flex flex-row gap-3 pt-3">
                                                <div className="w-10 h-10 bg-[#214079]/15 styled-shape rounded-lg flex items-center justify-center">
                                                    <Calendar size={18} className="text-[#214079]" />
                                                </div>
                                                <div className="leading-2">
                                                    <DialogTitle>New Booking</DialogTitle>
                                                    <DialogDescription>Add and manage bookings in your organization</DialogDescription>
                                                </div>
                                            </DialogHeader>
                                        )}
                                        <BookingForm
                                            mode="add"
                                            roomData={filtered}
                                            roomId={room.id}
                                            existingBookings={room.upcomingReservations}
                                            onCompleteChange={(complete) => setBookingCompleteRoomId(complete ? room.id : null)}
                                        />
                                    </DialogContent>
                                </Dialog>
                            )}
                            <div className="flex gap-3">
                                <Dialog
                                    open={editRoomId === room.id}
                                    onOpenChange={(open) => {
                                        setEditRoomId(open ? room.id : null)
                                        if (!open) setEditFormCompleteRoomId(null)
                                    }}
                                >
                                    <Can resource="rooms" action="edit">
                                        <DialogTrigger
                                            render={
                                                <Button
                                                    className="flex-1 bg-card py-2 text-xs font-bold styled-shape rounded-lg transition-colors border border-primary/20 shadow-md text-primary hover:bg-primary/8 cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm"
                                                >
                                                    <Edit2 size={10} className="inline mr-1" />Edit
                                                </Button>
                                            }
                                        />
                                    </Can>
                                    <DialogContent className="styled-shape rounded-lg">
                                        {editFormCompleteRoomId !== room.id && (
                                            <DialogHeader className="flex flex-row gap-3 pt-3">
                                                <div className="w-10 h-10 bg-[#214079]/15 styled-shape rounded-lg flex items-center justify-center">
                                                    <Pencil size={18} className="text-[#214079]" />
                                                </div>
                                                <div className="leading-2">
                                                    <DialogTitle>Edit room</DialogTitle>
                                                    <DialogDescription>Room {room.number} — {room.type}</DialogDescription>
                                                </div>
                                            </DialogHeader>
                                        )}
                                        <RoomForm
                                            mode="edit"
                                            onCompleteChange={(complete) => setEditFormCompleteRoomId(complete ? room.id : null)}
                                            onClose={() => setEditRoomId(null)}
                                            defaultValues={room}
                                        />
                                    </DialogContent>
                                </Dialog>
                                {room.status !== "maintenance" && (
                                    <Dialog
                                        open={maintenanceFormRoomId === room.id}
                                        onOpenChange={(open) => setMaintenanceFormRoomId(open ? room.id : null)}
                                    >
                                        <Can resource="rooms" action="edit">
                                            <DialogTrigger
                                                render={
                                                    <Button className="flex-1 bg-card py-2 text-xs font-bold styled-shape rounded-lg transition-colors border border-amber-500/20 shadow-md text-amber-600 hover:bg-amber-500/8 cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm">
                                                        <Wrench size={10} className="inline mr-1" />Log
                                                    </Button>
                                                }
                                            />
                                        </Can>
                                        <DialogContent className="styled-shape rounded-lg">
                                            <DialogHeader className="flex flex-row gap-3 pt-3">
                                                <div className="w-10 h-10 bg-[#214079]/15 styled-shape rounded-lg flex items-center justify-center">
                                                    <Wrench size={18} className="text-[#214079]" />
                                                </div>
                                                <div className="leading-2">
                                                    <DialogTitle>Log Maintenance</DialogTitle>
                                                    <DialogDescription>Room {room.number} — {room.type}</DialogDescription>
                                                </div>
                                            </DialogHeader>
                                            <MaintenanceForm
                                                roomId={room.id}
                                                onSuccess={() => setMaintenanceFormRoomId(null)}
                                            />
                                        </DialogContent>
                                    </Dialog>
                                )}
                                <AlertDialog
                                    open={deleteRoomId === room.id}
                                    onOpenChange={(open) => setDeleteRoomId(open ? room.id : null)}
                                >
                                    <Can resource="rooms" action="delete">
                                        <AlertDialogTrigger
                                            render={
                                                <Button
                                                    disabled={!isOnline || room.status === "occupied"}
                                                    className="bg-card py-2 px-3 text-xs font-bold styled-shape rounded-lg transition-colors border border-destructive/20 shadow-md text-destructive hover:bg-destructive/8 cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                                                >
                                                    <Trash2 size={12} />
                                                </Button>
                                            }
                                        />
                                    </Can>
                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>Delete Room {room.number}?</AlertDialogTitle>
                                            <AlertDialogDescription>
                                                This permanently removes the room and cannot be undone.
                                            </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel className="cursor-pointer">Cancel</AlertDialogCancel>
                                            <Button
                                                disabled={removingRoom}
                                                onClick={() => removeRoom(room.id)}
                                                className="bg-destructive text-white hover:bg-destructive/90 cursor-pointer"
                                            >
                                                {removingRoom ? <Spinner className="h-4 w-4" /> : "Delete Room"}
                                            </Button>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </div>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    )
}
export default RoomCard
