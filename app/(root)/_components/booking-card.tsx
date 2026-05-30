'use client'

import SectionHeader from "@/components/section-header";
import {BOOKINGS} from "@/constants/utils";
import {formatCurrency} from "@/lib/utils";
import Image from "next/image";
import BookingStatusBadge from "@/app/(root)/_components/booking-status-badge";


const BookingCard = () => {
    return (
        <>
            <SectionHeader
                title="Upcoming Arrivals"
                subtitle="Today's check-ins"
                action={<button className="text-xs text-[#C4A84C] hover:text-[#8B7235] font-semibold transition-colors">View calendar →</button>}
            />
            <div className="space-y-2">
                {BOOKINGS.filter(b => b.status !== "checked-out").slice(0, 5).map((b) => (
                    <div key={b.id} className="flex items-center gap-3 p-3 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors">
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
                            <p className="text-xs font-semibold text-foreground truncate">{b.guest}</p>
                            <p className="text-[10px] text-muted-foreground">{b.nights} nights · {b.checkIn}</p>
                        </div>
                        <div className="text-right shrink-0">
                            <p className="text-xs font-bold text-foreground">{formatCurrency(b.amount)}</p>
                            <BookingStatusBadge status={b.status} />
                        </div>
                    </div>
                ))}
            </div>
        </>
    )
}
export default BookingCard
