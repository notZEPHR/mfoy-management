'use client'

import { useState } from 'react'
import SearchInput from "@/components/search-input";
import FilterButton from "@/components/filter-button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger
} from "@/components/ui/dialog";
import {Button} from "@/components/ui/button";
import ImportForm from "@/app/(root)/_components/import-form";
import ExportButton from "@/components/export-button";
import {BOOKINGS} from "@/constants/utils";
import {ArrowUpRight, Calendar, ArrowDownLeft, Edit2, Eye, MoreHorizontal, Plus, Upload, XCircle } from "lucide-react";
import InfoCard from "@/app/(root)/_components/info-card";
import DataTable from "@/app/(root)/_components/data-table";
import BookingStatusBadge from "@/app/(root)/_components/booking-status-badge";
import {formatCurrency, formatDate, getMonthName} from "@/lib/utils";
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

const BookingsWrapper = () => {
    const [months, setMonths] = useState<string[]>([]);
    const [search, setSearch] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [cancelBooking, setCancelBooking] = useState<boolean>(false)
    const [booking, setBooking] = useState<Booking | null>(null)
    const [bookingId, setBookingId] = useState<string | null>(null);
    const [editBookingId, setEditBookingId] = useState<string | null>(null);

    const filtered = BOOKINGS.filter(b => {
        const matchSearch =
            b.guest.toLowerCase().includes(search.toLowerCase()) ||
            b.room.toLowerCase().includes(search.toLowerCase());
        const matchMonth =
            months.length === 0 ||
            months.includes(getMonthName(new Date(b.checkIn).getMonth()));
        return matchSearch && matchMonth;
    });


    const handleMonthChange = (value: string[]) => {
        setMonths(value);
        setCurrentPage(1);
    };

    const totalPages = Math.ceil(filtered.length / pageSize);
    const paginatedItems = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    return (
        <div>
            <div className="flex items-center gap-3 mb-5 flex-wrap">
                <SearchInput search={search} setSearch={setSearch} placeholder="Search guest, room, or booking reference"/>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 no-scrollbar">
                    <FilterButton value={months} onChange={handleMonthChange} />
                    <Dialog>
                        <DialogTrigger
                            render={
                                <Button className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground rounded-xl text-sm font-bold transition-colors cursor-pointer">
                                    <Upload size={14} /> Import
                                </Button>
                            }
                        />
                        <DialogContent>
                            <DialogHeader className="flex flex-row gap-3 pt-3">
                                <div className="w-10 h-10 bg-[#C4A84C]/15 rounded-xl flex items-center justify-center">
                                    <Upload size={18} className="text-[#C4A84C]" />
                                </div>
                                <div className="leading-2">
                                    <DialogTitle>Import Bookings</DialogTitle>
                                    <DialogDescription>Add more than one bookings at once</DialogDescription>
                                </div>
                            </DialogHeader>
                            <ImportForm
                                headers={["Guest", "Phone", "From", "To", "Room", "Check In", "Check Out", "Nights", "Amount", "status", ""]}
                                fileName="bookings_import_template"
                                sheetName="bookings"
                            />
                        </DialogContent>
                    </Dialog>

                    <ExportButton
                        headers={["Guest", "Phone", "From", "To", "Room", "Check In", "Check Out", "Nights", "Amount", "status"]}
                        rows={BOOKINGS.map((s) => [
                            s.guest,
                            s.phone,
                            s.from,
                            s.to,
                            s.room,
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
                <Dialog>
                    <DialogTrigger
                        render={
                            <Button className="flex items-center justify-center gap-2 px-4 py-2 bg-[#C4A84C] hover:bg-[#B89840] text-[#1A1815] rounded-xl text-sm font-bold transition-colors shadow-sm md:ml-auto cursor-pointer">
                                <Plus size={14} /> <span className="md:inline">New Booking</span>
                            </Button>
                        }
                    />
                    <DialogContent>
                        <DialogHeader className="flex flex-row gap-3 pt-3">
                            <div className="w-10 h-10 bg-[#C4A84C]/15 rounded-xl flex items-center justify-center">
                                <Calendar size={18} className="text-[#C4A84C]" />
                            </div>
                            <div className="leading-2">
                                <DialogTitle>New Booking</DialogTitle>
                                <DialogDescription>Add and manage bookings in your organization</DialogDescription>
                            </div>
                        </DialogHeader>
                        <BookingForm mode="add"/>
                    </DialogContent>
                </Dialog>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                <InfoCard label="Total Bookings" value={BOOKINGS.length}/>
                <InfoCard label="Active Stays" value={BOOKINGS.filter(b => b.status === "active").length}/>
                <InfoCard label="Upcoming" value={BOOKINGS.filter(b => b.status === "upcoming").length}/>
            </div>

            <DataTable
                headers={["Guest", "Room", "Check In", "Check Out", "Nights", "Amount", "status", ""]}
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
                {paginatedItems.map((b) => (
                    <tr key={b.id} className="hover:bg-muted/20 transition-colors group">
                        <td className="px-4 py-3.5">
                            <div className="text-sm font-semibold text-foreground whitespace-nowrap">{b.guest}</div>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-muted-foreground max-w-40 truncate">{b.room}</td>
                        <td className="px-4 py-3.5 text-xs text-muted-foreground whitespace-nowrap">{formatDate(new Date(b.checkIn))}</td>
                        <td className="px-4 py-3.5 text-xs text-muted-foreground whitespace-nowrap">{formatDate(new Date(b.checkOut))}</td>
                        <td className="px-4 py-3.5 text-sm font-bold text-foreground font-mono">{b.nights}</td>
                        <td className="px-4 py-3.5 text-sm font-bold text-foreground font-mono">{formatCurrency(b.amount)}</td>
                        <td className="px-4 py-3.5"><BookingStatusBadge status={b.status} /></td>
                        <td className="px-4 py-3.5">
                            <div className="relative">
                                <DropdownMenu>
                                    <DropdownMenuTrigger render={
                                        <Button
                                            variant="ghost"
                                            className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors opacity-0 group-hover:opacity-100 cursor-pointer"
                                        >
                                            <MoreHorizontal size={14} />
                                        </Button>
                                    }/>
                                    <DropdownMenuContent>
                                        <DropdownMenuItem className="cursor-pointer" onClick={() => setBookingId(bookingId === b.id ? null : b.id)}>
                                            <Eye size={10} className="mr-2" />
                                            <span className="text-xs text-foreground">View Details</span>
                                        </DropdownMenuItem>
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
                                        {b.status === "upcoming" && (
                                            <>
                                                <DropdownMenuItem className="cursor-pointer">
                                                    <ArrowDownLeft size={10} className="mr-2" />
                                                    <span className="text-xs text-foreground">Check In</span>
                                                </DropdownMenuItem>
                                                <DropdownMenuItem className="cursor-pointer" onClick={() => setCancelBooking(true)}>
                                                    <XCircle size={10} className="mr-2" />
                                                    <span className="text-xs text-foreground">Cancel</span>
                                                </DropdownMenuItem>
                                            </>
                                        )}
                                        {b.status === "active" && (
                                            <DropdownMenuItem className="cursor-pointer">
                                                <ArrowUpRight size={10} className="mr-2" />
                                                <span className="text-xs text-foreground">Check Out</span>
                                            </DropdownMenuItem>
                                        )}
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                        </td>
                    </tr>
                ))}
            </DataTable>
            {filtered.length === 0 && (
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
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>View Details</DialogTitle>
                        <DialogDescription>Follow up on important booking information</DialogDescription>
                    </DialogHeader>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <p className="text-sm font-semibold text-foreground mb-1">Guest</p>
                            <p className="text-xs text-muted-foreground">
                                {BOOKINGS.find((b) => b.id === bookingId)?.guest}
                            </p>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
            <Dialog open={!!editBookingId} onOpenChange={() => setEditBookingId(null)}>
                <DialogTrigger className="hidden" />
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Edit Booking</DialogTitle>
                        <DialogDescription>Update booking details</DialogDescription>
                    </DialogHeader>
                    <BookingForm
                        mode="edit"
                        defaultValues={
                            {
                                id: booking?.id,
                                name: booking?.guest ?? "",
                                phone: booking?.phone ?? "",
                                from: booking?.from ?? "",
                                to: booking?.to ?? "",
                                room: booking?.room ?? "",
                                status: booking?.status as BookingStatus,
                                checkIn: booking?.checkIn ?? "",
                                checkOut: booking?.checkOut ?? "",
                                method: booking?.method as PaymentMethod,
                                amount: booking?.amount,
                                nights: booking?.nights,
                            }
                        }
                    />
                </DialogContent>
            </Dialog>
            <AlertDialog open={cancelBooking} onOpenChange={setCancelBooking}>
                <AlertDialogTrigger className="hidden" />
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Cancel Booking</AlertDialogTitle>
                        <AlertDialogDescription>Are you sure you want to this booking? This action cannot be undone</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel
                            className="cursor-pointer"
                        >
                            Cancel
                        </AlertDialogCancel>
                        <Button
                            className="bg-destructive text-white hover:bg-destructive/90 cursor-pointer"
                        >
                            Cancel
                        </Button>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
export default BookingsWrapper
