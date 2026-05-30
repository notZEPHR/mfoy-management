'use client'

import {Badge} from "@/components/ui/badge";
import {AlertTriangle, CheckCircle, XCircle} from "lucide-react";

const StockBadge = ({ status }: { status: string }) => {
    if (status === "in-stock") return <Badge className="bg-emerald-500/10 text-emerald-600"><CheckCircle size={9} />In Stock</Badge>;
    if (status === "low-stock") return <Badge className="bg-amber-500/10 text-amber-600"><AlertTriangle size={9} />Low Stock</Badge>;
    return <Badge className="bg-red-500/10 text-red-500"><XCircle size={9} />Out of Stock</Badge>
}
export default StockBadge
