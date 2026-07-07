'use client'

import SectionHeader from "@/components/section-header";
import {formatCurrency, formatDate} from "@/lib/utils";
import Image from "next/image";
import BookingStatusBadge from "@/app/(root)/_components/booking-status-badge";
import {listBookings} from "@/lib/actions/lodge/bookings/queries";
import {useOrg} from "@/lib/context/org-context";
import { useQuery } from "@tanstack/react-query";
import {Skeleton} from "@/components/ui/skeleton";
import {Roles} from "@/types/utils";


const BookingCard = ({ orgId }: { orgId?: string }) => {
    const {isOrgLoading, role} = useOrg()

    const now = new Date()
    const year = now.getFullYear()
    const month = now.getMonth() + 1

    const {data: bookings = [], isLoading: isBookingsLoading} = useQuery({
        queryKey: ['bookings', orgId, year, month],
        queryFn: () => listBookings(year, month, role as Roles),
        enabled: !!orgId,
        staleTime: 24 * 60 * 60 * 1000,
    })

    const isLoading = isOrgLoading || isBookingsLoading;

    const upcoming = bookings.filter(b => b.status !== "checked-out").slice(0, 5)

    return (
        <>
            <SectionHeader
                title="Upcoming Arrivals"
                subtitle="Today's check-ins"
                action="bookings"
            />
            <div className="space-y-2">
                {isLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                        <div key={i} className="flex items-center gap-3 p-3 styled-shape rounded-lg bg-muted/30">
                            <Skeleton className="w-7 h-7 rounded-full shrink-0" />
                            <div className="flex-1 min-w-0 space-y-1.5">
                                <Skeleton className="h-3 w-28" />
                                <Skeleton className="h-2.5 w-20" />
                            </div>
                            <div className="flex flex-col items-end gap-1.5 shrink-0">
                                <Skeleton className="h-3 w-16" />
                                <Skeleton className="h-5 w-14 rounded-full" />
                            </div>
                        </div>
                    ))
                ) : upcoming.length === 0 ? (
                    <p className="text-xs text-muted-foreground text-center py-6">No upcoming arrivals</p>
                ) : (
                    upcoming.map((b) => (
                        <div key={b.id} className="flex items-center gap-3 p-3 styled-shape rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors">
                            <div className="w-7 h-7 rounded-full bg-muted shrink-0 overflow-hidden">
                                <Image
                                    src="/images/aisha-mwenda.png"
                                    alt="profile-image"
                                    className="w-full h-full object-cover"
                                    width={28}
                                    height={28}
                                />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-xs font-semibold text-foreground truncate">{b.guestName}</p>
                                <p className="text-[10px] text-muted-foreground">{b.nights} nights · {formatDate(b.checkIn)}</p>
                            </div>
                            <div className="text-right shrink-0">
                                <p className="text-xs font-bold text-foreground">{formatCurrency(b.amount)}</p>
                                <BookingStatusBadge status={b.status} />
                            </div>
                        </div>
                    ))
                )}
            </div>
        </>
    )
}
export default BookingCard
