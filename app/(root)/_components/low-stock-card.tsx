'use client'

import SectionHeader from "@/components/section-header";
import StockBadge from "@/components/stock-badge";
import {Package} from "lucide-react";
import {listInventory} from "@/lib/actions/hardware/inventory/queries";
import {useOrg} from "@/lib/context/org-context";
import { useQuery } from "@tanstack/react-query";
import {getStockStatus} from "@/lib/utils";
import {Skeleton} from "@/components/ui/skeleton";

const LowStockCard = () => {
    const {activeOrganization} = useOrg()

    const orgId = activeOrganization?.id
    const {data: inventoryItems = [], isLoading: loadingInventoryItems} = useQuery({
        queryKey: ["inventory", orgId],
        queryFn: listInventory,
        enabled: !!orgId,
        staleTime: 7 * 60 * 60 & 1000,
    })

    const lowStockItems = inventoryItems.filter(i => getStockStatus(i.units) !== "in-stock")

    return (
        <>
            <SectionHeader
                title="Low Stock Alerts"
                subtitle="Items requiring reorder"
                action="inventory"
            />
            <div className="space-y-2">
                {loadingInventoryItems ? (
                    Array.from({ length: 4 }).map((_, index) => (
                        <div key={index} className="flex items-center gap-3 p-3 rounded-xl bg-muted/30">
                            <Skeleton className="w-8 h-8 rounded-lg shrink-0" />
                            <div className="flex-1 min-w-0 space-y-1.5">
                                <Skeleton className="h-3 w-32" />
                                <Skeleton className="h-2.5 w-12" />
                            </div>
                            <Skeleton className="h-5 w-16 rounded-full" />
                        </div>
                    ))
                ) : lowStockItems.length === 0 ? (
                    <div className="text-center py-10">
                        <div className="w-10 h-10 bg-muted rounded-xl flex items-center justify-center mx-auto mb-2">
                            <Package size={16} className="text-muted-foreground" />
                        </div>
                        <p className="text-xs font-semibold text-foreground">All stocked up</p>
                        <p className="text-[10px] text-muted-foreground">No items need reordering</p>
                    </div>
                ) : (
                    lowStockItems.map((item) => (
                        <div key={item.id} className="flex items-center gap-3 p-3 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors">
                            <div className="w-8 h-8 bg-muted rounded-lg flex items-center justify-center shrink-0">
                                <Package size={13} className="text-muted-foreground" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-xs font-semibold text-foreground truncate">{item.name}</p>
                                <p className="text-[10px] text-muted-foreground">{item.units} left</p>
                            </div>
                            <StockBadge status={getStockStatus(item.units)} />
                        </div>
                    ))
                )}
            </div>
        </>
    )
}
export default LowStockCard
