'use client'

import SectionHeader from "@/components/section-header";
import { PieChart } from "lucide-react";
import {useOrg} from "@/lib/context/org-context";
import { useQuery } from "@tanstack/react-query";
import {salesByCategory} from "@/lib/actions/dashboard/queries";
import {Roles} from "@/types/utils";

const SalesCategories = () => {
    const {activeOrganization, isOrgLoading, role} = useOrg()

    const monthKey = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Africa/Dar_es_Salaam",
        year: "numeric",
        month: "2-digit",
    }).format(new Date())

    const orgId = activeOrganization?.id
    const {data: categoryData = [], isLoading: loadingCategoryData} = useQuery({
        queryKey: ["sales-by-category", orgId, monthKey],
        queryFn: () => salesByCategory(role as Roles),
        enabled: !!orgId,
        staleTime: 30 * 60 * 1000,
    })

    const isLoading = isOrgLoading || loadingCategoryData;

    const hasData = categoryData.length > 0 && categoryData.some((item) => item.value > 0);
    return (
        <>
            <SectionHeader title="Sales by Category" subtitle="This month" />
            <div className="space-y-4 mt-1">
                {isLoading ? (
                    <div className="space-y-4 mt-1">
                        {Array.from({ length: 5 }).map((_, i) => (
                            <div key={i}>
                                <div className="flex items-center justify-between mb-1.5">
                                    <div className="h-3 w-28 bg-muted rounded animate-pulse" />
                                    <div className="h-3 w-5 bg-muted rounded animate-pulse" />
                                </div>
                                <div className="h-2 bg-muted rounded-full animate-pulse" />
                            </div>
                        ))}
                    </div>
                ) : hasData ? (
                    <div className="space-y-4 mt-1">
                        {categoryData.map((item) => (
                            <div key={item.id}>
                                <div className="flex items-center justify-between text-xs mb-1.5">
                                    <span className="text-foreground font-medium">{item.name}</span>
                                    <span className="text-muted-foreground font-mono">{item.value}%</span>
                                </div>
                                <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                                    <div className="h-full rounded-full" style={{ width: `${item.value}%`, backgroundColor: item.color }} />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center text-center py-10 mt-1">
                        <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-muted mb-3">
                            <PieChart size={18} className="text-muted-foreground" />
                        </div>
                        <p className="text-sm font-semibold text-foreground">No sales yet this month</p>
                        <p className="text-xs text-muted-foreground mt-1 max-w-55">
                            Category breakdowns will appear here once you’ve recorded sales.
                        </p>
                    </div>
                )}

            </div>
        </>
    )
}
export default SalesCategories
