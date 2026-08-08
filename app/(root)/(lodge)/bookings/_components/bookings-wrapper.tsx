'use client'

import { useState } from 'react'
import SearchInput from "@/components/search-input";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger
} from "@/components/ui/dialog";
import {Button} from "@/components/ui/button";
import BookingImportForm from "@/app/(root)/(lodge)/bookings/_components/booking-import-form";
import ExportButton from "@/components/export-button";
import {ArrowUpRight, Calendar, ArrowDownLeft, Edit2, Eye, MoreHorizontal, Plus, Upload, XCircle, UserX } from "lucide-react";
import InfoCard from "@/app/(root)/_components/info-card";
import DataTable from "@/app/(root)/_components/data-table";
import BookingStatusBadge from "@/app/(root)/_components/booking-status-badge";
import {capitalizeFirstLetter, formatCurrency, formatDate, toDateInputValue} from "@/lib/utils";
import Pagination from "@/app/(root)/_components/pagination";
import {DropdownMenu, DropdownMenuContent, DropdownMenuTrigger, DropdownMenuItem} from "@/components/ui/dropdown-menu";
import {
    AlertDialog, AlertDialogCancel,
    AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger
} from "@/components/ui/alert-dialog";
import BookingForm from "@/app/(root)/(lodge)/bookings/_components/booking-form";
import {Booking, BookingStatus, PaymentMethod} from "@/types/utils";
import {useOrg} from "@/lib/context/org-context";
import {BookingSkeleton} from "@/components/global-skeletons";
import {useNetwork} from "@/components/providers/network-provider";
import {listBookings} from "@/lib/actions/lodge/bookings/queries";
import {Can} from "@/lib/permissions/client";
import {useQuery} from "@tanstack/react-query";
import {Skeleton} from "@/components/ui/skeleton";
import {listRooms} from "@/lib/actions/lodge/rooms/queries";
import {cancelBooking, checkIn, checkOut, markNoShow} from "@/lib/actions/lodge/bookings/mutations";
import {useBookingStatusMutation} from "@/lib/hooks/use-booking-status-mutation";
import MonthFilter from "@/components/month-filter";

const BookingsWrapper = () => {
    const [search, setSearch] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [cancelBookingDialog, setCancelBookingDialog] = useState<boolean>(false)
    const [booking, setBooking] = useState<Booking | null>(null)
    const [addBooking, setAddBooking] = useState<boolean>(false)
    const [importOpen, setImportOpen] = useState<boolean>(false)
    const [bookingId, setBookingId] = useState<string | null>(null);
    const [editBookingId, setEditBookingId] = useState<string | null>(null);
    const [isBookingFormComplete, setIsBookingFormComplete] = useState<boolean>(false);
    const [isEditBookingFormComplete, setIsEditBookingFormComplete] = useState<boolean>(false);
    const {isOrgSwitching, isOrgLoading, activeOrganization} = useOrg()
    const {isOnline} = useNetwork()

    const orgId = activeOrganization?.id

    const now = new Date()
    const [period, setPeriod] = useState<{ year: number, month: number }>({
        year: now.getFullYear(),
        month: now.getMonth() + 1,
    })
    const { data: roomData = [], isLoading: loadingRooms } = useQuery({
        queryKey: ['rooms', orgId],
        queryFn: () => listRooms(),
        enabled: !!orgId,
        staleTime: 24 * 60 * 60 * 1000,
    })


    const {data: bookings = [], isLoading: isBookingsLoading, isFetching} = useQuery({
        queryKey: ['bookings', orgId, period.year, period.month],
        queryFn: () => listBookings(period.year, period.month),
        enabled: !!orgId,
        staleTime: 24 * 60 * 60 * 1000,
    })

    const isLoading = isOrgLoading || isBookingsLoading;

    const { mutate: checkInGuest, isPending: checkingInGuest } = useBookingStatusMutation(
        ({ bookingId, roomId, guestName }) => checkIn(bookingId, roomId, guestName),
        "checked-in",
        "Guest checked in",
        // "Failed to check in guest",
        period.year,
        period.month
    )

    const { mutate: checkOutGuest, isPending: checkingOutGuest } = useBookingStatusMutation(
        ({ bookingId, roomId, guestName }) => checkOut(bookingId, roomId, guestName),
        "checked-out",
        "Guest checked out",
        // "Failed to check out guest",
        period.year,
        period.month
    )

    const { mutate: cancelReservation, isPending: cancellingReservation } = useBookingStatusMutation(
        ({ bookingId, roomId, guestName }) => cancelBooking(bookingId, roomId, guestName),
        "cancelled",
        "Reservation cancelled",
        // "Failed to cancel reservation",
        period.year,
        period.month
    )

    const { mutate: markGuestNoShow, isPending: markingNoShow } = useBookingStatusMutation(
        ({ bookingId, roomId, guestName }) => markNoShow(bookingId, roomId, guestName),
        "no-show",
        "Marked as no-show",
        period.year,
        period.month
    )

    const filtered = bookings.filter(b =>
        b.guestName.toLowerCase().includes(search.toLowerCase()) ||
        b.roomNumber?.toLowerCase().includes(search.toLowerCase())
    );

    const totalPages = Math.ceil(filtered.length / pageSize);
    const paginatedItems = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    if (isOrgSwitching) {
        return (
            <BookingSkeleton/>
        )
    }

    return (
        <div>
            <div className="flex flex-col md:flex-row gap-3 mb-5 items-stretch md:items-center">
                <SearchInput search={search} setSearch={setSearch} placeholder="Search guest or room"/>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 no-scrollbar">
                    <MonthFilter
                        value={period}
                        onChange={(p) => { setPeriod(p); setCurrentPage(1); }}
                    />
                    <Dialog open={importOpen} onOpenChange={setImportOpen}>
                        <DialogTrigger
                            render={
                                <Button className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground styled-shape rounded-lg text-sm font-bold transition-colors cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm">
                                    <Upload size={14} /> Import
                                </Button>
                            }
                        />
                        <DialogContent className="styled-shape styled-shape rounded-lg">
                            <DialogHeader className="flex flex-row gap-3 pt-3">
                                <div className="w-10 h-10 bg-[#214079]/15 styled-shape rounded-lg flex items-center justify-center">
                                    <Upload size={18} className="text-[#214079]" />
                                </div>
                                <div className="leading-2">
                                    <DialogTitle>Import Bookings</DialogTitle>
                                    <DialogDescription>Add more than one bookings at once</DialogDescription>
                                </div>
                            </DialogHeader>
                            <BookingImportForm onImported={() => setImportOpen(false)} />
                        </DialogContent>
                    </Dialog>

                    <ExportButton
                        headers={["Guest", "Phone", "From", "To", "Room", "Check In", "Check Out", "Nights", "Amount", "status"]}
                        rows={bookings.map((s) => [
                            s.guestName,
                            s.guestPhone,
                            s.from,
                            s.to,
                            s.roomNumber ?? "",
                            s.checkIn,
                            s.checkOut,
                            s.nights,
                            s.amount,
                            s.status
                        ])}
                        filename="all_bookings"
                        sheetName="bookings"
                    />
                </div>
                <Dialog open={addBooking} onOpenChange={(open) => {
                    setAddBooking(open)
                    if (!open) setIsBookingFormComplete(false)
                }}>
                    <Can resource="bookings" action="create">
                        <DialogTrigger
                            render={
                                <Button disabled={!isOnline} className="flex items-center justify-center gap-2 px-4 py-2 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] styled-shape rounded-lg text-sm font-bold transition-colors shadow-md md:ml-auto cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm">
                                    <Plus size={14} /> <span className="md:inline">New Booking</span>
                                </Button>
                            }
                        />
                    </Can>
                    <DialogContent className="styled-shape styled-shape rounded-lg">
                        {!isBookingFormComplete && (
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
                            roomData={roomData}
                            loadingRooms={loadingRooms}
                            onCompleteChange={setIsBookingFormComplete}
                        />
                    </DialogContent>
                </Dialog>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                <InfoCard label="Total Bookings" value={bookings.length} loading={isLoading}/>
                <InfoCard label="Active Stays" value={bookings.filter(b => b.status === "checked-in").length} loading={isLoading}/>
                <InfoCard label="Upcoming" value={bookings.filter(b => b.status === "reserved").length} loading={isLoading}/>
            </div>

            <DataTable
                headers={["Guest", "Room", "Check In", "Check Out", "Nights", "Amount", "status", "Handled By", ""]}
                pagination={
                    filtered.length > 0 && (
                        <Pagination
                            currentPage={currentPage}
                            totalPages={totalPages}
                            pageSize={pageSize}
                            totalItems={filtered.length}
                            onPageChange={setCurrentPage}
                            onPageSizeChange={setPageSize}
                        />
                    )
                }
            >
                {(isLoading || isFetching) ? (
                    Array.from({ length: pageSize }).map((_, index) => (
                        <tr key={index}>
                            <td className="px-4 py-3.5"><Skeleton className="styled-shape rounded-lg h-5 w-28" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="styled-shape rounded-lg h-5 w-20" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="styled-shape rounded-lg h-5 w-24" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="styled-shape rounded-lg h-5 w-24" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="styled-shape rounded-lg h-5 w-10" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="styled-shape rounded-lg h-5 w-20" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="styled-shape rounded-full h-6 w-16 " /></td>
                            <td className="px-4 py-3.5"><Skeleton className="styled-shape rounded-lg h-5 w-28" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="styled-shape rounded-lg h-5 w-5" /></td>
                        </tr>
                    ))
                ) : (
                    paginatedItems.map((b) => (
                        <tr key={b.id} className="hover:bg-muted/20 transition-colors group">
                            <td className="px-4 py-3.5">
                                <div className="text-sm font-semibold text-foreground whitespace-nowrap">{b.guestName}</div>
                            </td>
                            <td className="px-4 py-3.5 text-xs text-muted-foreground max-w-40 truncate">{b.roomNumber}</td>
                            <td className="px-4 py-3.5 text-xs text-muted-foreground whitespace-nowrap">{formatDate(new Date(b.checkIn))}</td>
                            <td className="px-4 py-3.5 text-xs text-muted-foreground whitespace-nowrap">{formatDate(new Date(b.checkOut))}</td>
                            <td className="px-4 py-3.5 text-sm font-bold text-foreground font-mono">{b.nights}</td>
                            <td className="px-4 py-3.5 text-sm font-bold text-foreground font-mono">{formatCurrency(b.amount)}</td>
                            <td className="px-4 py-3.5"><BookingStatusBadge status={b.status} /></td>
                            <td className="px-4 py-3.5">
                                <div className="text-sm font-semibold text-foreground whitespace-nowrap">{b.handledByName}</div>
                            </td>
                            <td className="px-4 py-3.5">
                                <div className="relative">
                                    <DropdownMenu>
                                        <DropdownMenuTrigger render={
                                            <Button
                                                variant="ghost"
                                                className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors opacity:100 lg:opacity-0 group-hover:opacity-100 cursor-pointer"
                                            >
                                                <MoreHorizontal size={14} />
                                            </Button>
                                        }/>
                                        <DropdownMenuContent>
                                            <DropdownMenuItem className="cursor-pointer" onClick={() => setBookingId(bookingId === b.id ? null : b.id)}>
                                                <Eye size={10} className="mr-2" />
                                                <span className="text-xs text-foreground">View Details</span>
                                            </DropdownMenuItem>
                                            <Can resource="bookings" action="edit">
                                            {b.status !== "checked-out" && (
                                                <DropdownMenuItem
                                                    className="cursor-pointer"
                                                    onClick={() => {
                                                        setEditBookingId(editBookingId === b.id ? null : b.id)
                                                        setBooking(b)
                                                    }}
                                                >
                                                    <Edit2 size={10} className="mr-2" />
                                                    <span className="text-xs text-foreground">Edit Booking</span>
                                                </DropdownMenuItem>
                                            )}
                                            {b.status === "reserved" && (
                                                <>
                                                    <DropdownMenuItem
                                                        onClick={() => checkInGuest({ bookingId: b.id, roomId: b.roomId, guestName: b.guestName })}
                                                        disabled={!isOnline || checkingInGuest}
                                                        className="cursor-pointer"
                                                    >
                                                        <ArrowDownLeft size={10} className="mr-2" />
                                                        <span className="text-xs text-foreground">Check In</span>
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem disabled={!isOnline || checkingInGuest} className="cursor-pointer" onClick={() => {
                                                        setCancelBookingDialog(true)
                                                        setBooking(b)
                                                    }}>
                                                        <XCircle size={10} className="mr-2" />
                                                        <span className="text-xs text-foreground">Cancel</span>
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem
                                                        disabled={!isOnline || markingNoShow}
                                                        className="cursor-pointer"
                                                        onClick={() => markGuestNoShow({ bookingId: b.id, roomId: b.roomId, guestName: b.guestName })}
                                                    >
                                                        <UserX size={10} className="mr-2" />
                                                        <span className="text-xs text-foreground">Mark no-show</span>
                                                    </DropdownMenuItem>
                                                </>
                                            )}
                                            {b.status === "checked-in" && (
                                                <DropdownMenuItem
                                                    onClick={() => checkOutGuest({ bookingId: b.id, roomId: b.roomId, guestName: b.guestName })}
                                                    disabled={!isOnline || checkingOutGuest}
                                                    className="cursor-pointer"
                                                >
                                                    <ArrowUpRight size={10} className="mr-2" />
                                                    <span className="text-xs text-foreground">Check Out</span>
                                                </DropdownMenuItem>
                                            )}
                                            </Can>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </div>
                            </td>
                        </tr>
                    ))
                )}
            </DataTable>

            {(filtered.length === 0 && !isLoading) && (
                <div className="text-center py-20">
                    <div className="w-14 h-14 bg-muted rounded-2xl flex items-center justify-center mx-auto mb-4">
                        <Calendar size={22} className="text-muted-foreground" />
                    </div>
                    <p className="text-sm font-semibold text-foreground mb-1">No bookings found</p>
                    <p className="text-xs text-muted-foreground">Try adjusting your search or filters</p>
                </div>
            )}

            <Dialog open={!!bookingId} onOpenChange={() => setBookingId(null)}>
                <DialogTrigger className="hidden" />
                <DialogContent className="styled-shape rounded-lg">
                    {(() => {
                        const b = bookings.find((b) => b.id === bookingId)
                        if (!b) return null
                        return (
                            <>
                                <DialogHeader className="flex flex-row gap-3 pt-3">
                                    <div className="w-10 h-10 bg-[#214079]/15 styled-shape rounded-lg flex items-center justify-center shrink-0">
                                        <Calendar size={18} className="text-[#214079]" />
                                    </div>
                                    <div className="leading-2">
                                        <DialogTitle>Booking Details</DialogTitle>
                                        <DialogDescription>{b.guestName} — {b.roomNumber}</DialogDescription>
                                    </div>
                                </DialogHeader>

                                <div className="space-y-4">
                                    {/* Guest block */}
                                    <div className="bg-[#214079]/8 border border-[#214079]/15 styled-shape rounded-lg p-3.5">
                                        <div className="flex items-center justify-between mb-1.5">
                                            <p className="text-sm font-bold text-foreground">{b.guestName}</p>
                                            <BookingStatusBadge status={b.status} />
                                        </div>
                                        <p className="text-xs text-muted-foreground">{b.guestPhone}</p>
                                        {(b.from || b.to) && (
                                            <p className="text-[11px] text-muted-foreground mt-1">
                                                {b.from} {b.to && `→ ${b.to}`}
                                            </p>
                                        )}
                                    </div>

                                    {/* Stay details */}
                                    <div className="grid grid-cols-2 gap-3 bg-muted/40 styled-shape rounded-lg p-3.5">
                                        <div>
                                            <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-0.5">Room</p>
                                            <p className="text-sm font-semibold text-foreground">{b.roomNumber}</p>
                                        </div>
                                        <div>
                                            <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-0.5">Nights</p>
                                            <p className="text-sm font-semibold text-foreground font-mono">{b.nights}</p>
                                        </div>
                                        <div>
                                            <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-0.5">Check In</p>
                                            <p className="text-sm font-semibold text-foreground">{formatDate(new Date(b.checkIn))}</p>
                                        </div>
                                        <div>
                                            <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-0.5">Check Out</p>
                                            <p className="text-sm font-semibold text-foreground">{formatDate(new Date(b.checkOut))}</p>
                                        </div>
                                    </div>

                                    {/* Payment */}
                                    <div className="flex items-center justify-between bg-muted/40 styled-shape rounded-lg p-3.5">
                                        <div>
                                            <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-0.5">Payment Method</p>
                                            <p className="text-sm font-semibold text-foreground">{capitalizeFirstLetter(b.paymentMethod ?? "—")}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-0.5">Amount</p>
                                            <p className="text-base font-bold text-[#214079] font-mono">{formatCurrency(b.amount)}</p>
                                        </div>
                                    </div>
                                </div>
                            </>
                        )
                    })()}
                </DialogContent>
            </Dialog>
            <Dialog open={!!editBookingId} onOpenChange={(open) => {
                if (!open) {
                    setEditBookingId(null)
                    setIsEditBookingFormComplete(false)
                }
            }}>
                <DialogTrigger className="hidden" />
                <DialogContent className="styled-shape styled-shape rounded-lg">
                    {!isEditBookingFormComplete && (
                        <DialogHeader>
                            <DialogTitle>Edit Booking</DialogTitle>
                            <DialogDescription>Update booking details</DialogDescription>
                        </DialogHeader>
                    )}
                    <BookingForm
                        mode="edit"
                        roomData={roomData}
                        onCompleteChange={setIsEditBookingFormComplete}
                        onClose={() => setEditBookingId(null)}
                        defaultValues={
                            {
                                id: booking?.id,
                                guestName: booking?.guestName ?? "",
                                guestPhone: booking?.guestPhone ?? "",
                                from: booking?.from ?? "",
                                to: booking?.to ?? "",
                                roomId: booking?.roomId ?? "",
                                status: booking?.status as BookingStatus,
                                checkIn: toDateInputValue(booking?.checkIn),
                                checkOut: toDateInputValue(booking?.checkOut),
                                paymentMethod: booking?.paymentMethod as PaymentMethod,
                                amount: Number(booking?.amount) ?? 0,
                                nights: Number(booking?.nights) ?? 0,
                                handledByStaffId: booking?.handledByStaffId ?? null,
                                shiftId: booking?.shiftId ?? null,
                            }
                        }
                    />
                </DialogContent>
            </Dialog>
            <AlertDialog open={cancelBookingDialog} onOpenChange={setCancelBookingDialog}>
                <AlertDialogTrigger className="hidden" />
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Cancel Booking</AlertDialogTitle>
                        <AlertDialogDescription>Are you sure you want to this booking? This action cannot be undone</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel
                            disabled={cancellingReservation}
                            className="cursor-pointer"
                        >
                            Close
                        </AlertDialogCancel>
                        <Button
                            disabled={cancellingReservation}
                            onClick={() => {
                                if (!booking?.id || !booking.roomId) return
                                cancelReservation(
                                    { bookingId: booking.id, roomId: booking.roomId, guestName: booking.guestName },
                                    { onSuccess: () => {
                                        setCancelBookingDialog(false)
                                        setBooking(null)
                                    }}
                                )
                            }}
                            className="bg-destructive text-white hover:bg-destructive/90 cursor-pointer"
                        >
                            Cancel Booking
                        </Button>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
export default BookingsWrapper
