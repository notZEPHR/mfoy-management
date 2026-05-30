'use client'

import SectionHeader from "@/components/section-header";
import { INVENTORY_ITEMS } from "@/constants/utils";
import StockBadge from "@/components/stock-badge";
import {Package} from "lucide-react";

const LowStockCard = () => {
    return (
        <>
            <SectionHeader
                title="Low Stock Alerts"
                subtitle="Items requiring reorder"
                action={true}
            />
            <div className="space-y-2">
                {INVENTORY_ITEMS.filter(i => i.status !== "in-stock").map((item) => (
                    <div key={item.id} className="flex items-center gap-3 p-3 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors">
                        <div className="w-8 h-8 bg-muted rounded-lg flex items-center justify-center shrink-0">
                            <Package size={13} className="text-muted-foreground" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-foreground truncate">{item.name}</p>
                            <p className="text-[10px] text-muted-foreground">{item.stock} left · reorder at {item.reorder}</p>
                        </div>
                        <StockBadge status={item.status} />
                    </div>
                ))}
            </div>
        </>
    )
}
export default LowStockCard
