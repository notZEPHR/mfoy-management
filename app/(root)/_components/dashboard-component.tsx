'use client'

import ProfitChart from "./profit-chart";
import SalesCategories from "./sales-categories";
import OccupancyChart from "./occupancy-chart";
import ActivityCard from "./activity-card";
import LowStockCard from "./low-stock-card";
import BookingCard from "./booking-card";
import StatCard from "./stat-card";
import {getStats} from "@/constants/utils";
import {useOrg} from "@/lib/context/org-context";
import {DashboardSkeleton} from "@/components/global-skeletons";
import {getDashboardData} from "@/lib/actions/dashboard/queries";
import { useQuery } from "@tanstack/react-query";
import {Roles} from "@/types/utils";

const DashboardComponent = () => {
    const {activeOrganization, isOrgLoading, isOrgSwitching, role} = useOrg()
    const orgId = activeOrganization?.id

    const {data: stat, isLoading: loadingStats} = useQuery({
        queryKey: ['stats', orgId],
        queryFn: () => getDashboardData(activeOrganization?.type as "lodge" | "hardware", role as Roles),
        enabled: !!orgId,
        staleTime: 24 * 60 * 60 * 1000,
    })


    if (isOrgLoading || isOrgSwitching) {
        return (
            <DashboardSkeleton/>
        )
    }
    if (!activeOrganization) return (<div className="h-96 flex items-center justify-center">No organization found</div>);
    const stats = getStats(activeOrganization.type)
    const isHardware = activeOrganization.type === "hardware"

    const isLoading = isOrgLoading || loadingStats;


    return (
        <div className="space-y-5">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {stats?.map((s) => {
                    const {key, ...rest} = s
                    const live = stat?.[s.key as keyof typeof stat]
                    return (
                        <StatCard
                            key={s.title}
                            {...rest}
                            value={live?.value ?? 0}
                            pct={live?.pct ?? null}
                            direction={live?.direction ?? "flat"}
                            sentiment={live?.sentiment ?? "neutral"}
                            note={live?.note}
                            loading={isLoading}
                        />
                    )
                })}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <ProfitChart orgType={activeOrganization.type} orgId={orgId} />
                <div className="bg-card shadow-md styled-shape rounded-lg p-5">
                    {isHardware ? (
                        <SalesCategories />
                    ) : (
                        <OccupancyChart orgId={orgId}/>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <ActivityCard orgId={orgId}/>

                <div className="bg-card shadow-md styled-shape rounded-lg p-5">
                    {isHardware ? (
                        <LowStockCard/>
                    ) : (
                        <BookingCard orgId={orgId}/>
                    )}
                </div>
            </div>
        </div>
    )
}
export default DashboardComponent
