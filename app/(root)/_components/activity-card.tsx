'use client'

import SectionHeader from "@/components/section-header";
import {activityColors, activityIcons} from "@/constants/utils";
import {cn, formatTimeAgo} from "@/lib/utils";
import {Activity} from "lucide-react";
import {listRecentActivities} from "@/lib/actions/dashboard/queries";
import { useQuery } from "@tanstack/react-query";
import {Skeleton} from "@/components/ui/skeleton";
import {useOrg} from "@/lib/context/org-context";
import {Roles} from "@/types/utils";

const ActivityCard = ({ orgId }: { orgId?: string }) => {
    const {isOrgLoading, role} = useOrg()

    const {data: activities = [], isLoading: loadingActivities} = useQuery({
        queryKey: ['activities', orgId],
        queryFn: () => listRecentActivities(role as Roles),
        enabled: !!orgId,
        staleTime: 24 * 60 * 60 * 1000,
    })

    const isLoading = isOrgLoading || loadingActivities;
    return (
        <div className="bg-card shadow-md styled-shape rounded-lg p-5">
            <SectionHeader title="Activity Feed" subtitle="Live business events" />
            <div className="space-y-3.5">
                {isLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                        <div key={i} className="flex items-start gap-3">
                            <Skeleton className="w-7 h-7 styled-shape rounded-lg shrink-0 mt-0.5" />
                            <div className="flex-1 min-w-0 space-y-1.5">
                                <Skeleton className="h-3 w-full max-w-55 styled-shape rounded-lg" />
                                <Skeleton className="h-2.5 w-16 styled-shape rounded-lg" />
                            </div>
                        </div>
                    ))
                ) : activities.length === 0 ? (
                    <div className="flex flex-col items-center justify-center text-center py-10">
                        <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center mb-3">
                            <Activity size={20} className="text-muted-foreground" />
                        </div>
                        <p className="text-sm font-semibold text-foreground mb-1">No activity yet</p>
                        <p className="text-xs text-muted-foreground">
                            Bookings, payments, and updates will appear here
                        </p>
                    </div>
                ) : (
                    activities.slice(0, 6).map((item) => {
                        const Icon = activityIcons[item.type] || Activity;
                        return (
                            <div key={item.id} className="flex items-start gap-3">
                                <div className={cn("w-7 h-7 styled-shape rounded-lg flex items-center justify-center shrink-0 mt-0.5", activityColors[item.type])}>
                                    <Icon size={13} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-xs text-foreground leading-relaxed">{item.title}</p>
                                    <p className="text-[10px] text-muted-foreground mt-1">{formatTimeAgo(item.createdAt)}</p>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    )
}
export default ActivityCard
