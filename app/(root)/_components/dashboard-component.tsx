'use client'

import {useOrgStore} from "@/lib/store/organization-store";
import ProfitChart from "./profit-chart";
import SalesCategories from "./sales-categories";
import OccupancyChart from "./occupancy-chart";
import ActivityCard from "./activity-card";
import LowStockCard from "./low-stock-card";
import BookingCard from "./booking-card";
import StatCard from "./stat-card";
import {getStats} from "@/constants/utils";

const DashboardComponent = () => {
    const org = useOrgStore((state) => state.activeOrganization)
    if (!org) return null;
    const stats = getStats(org.type)
    const isHardware = org.type === "hardware"


    return (
        <div className="space-y-5">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {stats?.map((s) => <StatCard key={s.title} {...s} />)}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <ProfitChart orgType={org.type} />
                <div className="bg-card border border-border rounded-xl p-5">
                    {isHardware ? (
                        <SalesCategories />
                    ) : (
                        <OccupancyChart/>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <ActivityCard/>

                <div className="bg-card border border-border rounded-xl p-5">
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
