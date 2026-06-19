'use client'

import SectionHeader from "@/components/section-header";
import {NOTIFICATIONS, activityColors, activityIcons} from "@/constants/utils";
import {cn} from "@/lib/utils";
import {Activity} from "lucide-react";

const ActivityCard = () => {
    return (
        <div className="bg-card shadow-md styled-shape rounded-lg p-5">
            <SectionHeader title="Activity Feed" subtitle="Live business events" />
            <div className="space-y-3.5">
                {NOTIFICATIONS.map((item) => {
                    const Icon = activityIcons[item.type] || Activity;
                    return (
                        <div key={item.id} className="flex items-start gap-3">
                            <div className={cn("w-7 h-7 styled-shape rounded-lg flex items-center justify-center shrink-0 mt-0.5", activityColors[item.type])}>
                                <Icon size={13} />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-xs text-foreground leading-relaxed">{item.message}</p>
                                <p className="text-[10px] text-muted-foreground mt-1">{item.time}</p>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    )
}
export default ActivityCard
