'use client'

import {Badge} from "@/components/ui/badge";
import {CheckCircle, Clock, UserX} from "lucide-react";

const BookingStatusBadge = ({ status }: { status: string }) => {
    if (status === "checked-in") return <Badge className="bg-emerald-500/10 text-emerald-600"><CheckCircle size={9} />Active</Badge>;
    if (status === "reserved") return <Badge className="bg-[#C4A84C]/15 text-[#8B7235]"><Clock size={9} />Upcoming</Badge>;
    if (status === "cancelled") return <Badge className="bg-red-500/15 text-red-600"><Clock size={9} />Cancelled</Badge>;
    if (status === "no-show") return <Badge className="bg-orange-500/15 text-orange-600"><UserX size={9} />No-show</Badge>;
    return <Badge className="bg-muted text-muted-foreground">Checked Out</Badge>;
}
export default BookingStatusBadge
