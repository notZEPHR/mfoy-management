'use client'

import {cn} from "@/lib/utils";
import {Skeleton} from "@/components/ui/skeleton";

interface InfoCardProps {
    label: string;
    value: number | string;
    color?: string;
    loading?: boolean;
}
const InfoCard = ({ label, value, color, loading}: InfoCardProps) => {
    return (
        <div className="bg-card styled-shape rounded-lg p-4 flex sm:flex-col items-center sm:justify-center justify-between shadow-md">
            <p className="text-xs text-muted-foreground sm:mb-0.5 order-2 sm:order-0">{label}</p>
            <div className={cn("text-xl sm:text-2xl font-bold order-1 sm:order-0", color)} style={{ fontFamily: "var(--font-display)" }}>
                {loading ? (
                    <Skeleton className="h-6 w-10 mt-1 styled-shape rounded-lg" />
                ) : value}
            </div>
        </div>
    )
}
export default InfoCard
