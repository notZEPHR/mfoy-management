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

const DashboardComponent = () => {
    const {activeOrganization, isOrgLoading, isOrgSwitching} = useOrg()
    // const isLoading = useOrgStore((state) => state.isLoading)

    if (isOrgLoading || isOrgSwitching) {
        return (
            <DashboardSkeleton/>
        )
    }
    if (!activeOrganization) return (<div className="h-96 flex items-center justify-center">No organization found</div>);
    const stats = getStats(activeOrganization.type)
    const isHardware = activeOrganization.type === "hardware"

    return (
        <div className="space-y-5">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {stats?.map((s) => <StatCard key={s.title} {...s} />)}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <ProfitChart orgType={activeOrganization.type} />
                <div className="bg-card shadow-md styled-shape rounded-lg p-5">
                    {isHardware ? (
                        <SalesCategories />
                    ) : (
                        <OccupancyChart/>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <ActivityCard/>

                <div className="bg-card shadow-md styled-shape rounded-lg p-5">
                    {isHardware ? (
                        <LowStockCard/>
                    ) : (
                        <BookingCard/>
                    )}
                </div>
            </div>
        </div>
    )
}
export default DashboardComponent
