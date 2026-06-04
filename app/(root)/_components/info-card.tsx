'use client'

import {cn} from "@/lib/utils";

interface InfoCardProps {
    label: string;
    value: number | string;
    color?: string;
}
const InfoCard = ({ label, value, color}: InfoCardProps) => {
    return (
        <div className="bg-card border border-border rounded-xl p-4 flex sm:flex-col items-center sm:justify-center justify-between">
            <p className="text-xs text-muted-foreground sm:mb-0.5 order-2 sm:order-0">{label}</p>
            <p className={cn("text-xl sm:text-2xl font-bold order-1 sm:order-0", color)} style={{ fontFamily: "var(--font-display)" }}>{value}</p>
        </div>
    )
}
export default InfoCard
