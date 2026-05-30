'use client'

import {Badge} from "@/components/ui/badge";
import {CheckCircle, Clock} from "lucide-react";

const BookingStatusBadge = ({ status }: { status: string }) => {
    if (status === "active") return <Badge className="bg-emerald-500/10 text-emerald-600"><CheckCircle size={9} />Active</Badge>;
    if (status === "upcoming") return <Badge className="bg-[#C4A84C]/15 text-[#8B7235]"><Clock size={9} />Upcoming</Badge>;
    return <Badge className="bg-muted text-muted-foreground">Checked Out</Badge>;
}
export default BookingStatusBadge
