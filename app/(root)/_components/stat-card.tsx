'use client'

import {cn, formatCurrency} from "@/lib/utils";
import React from "react";
import {ArrowDownRight, ArrowUpRight} from "lucide-react";
import {Skeleton} from "@/components/ui/skeleton";

interface StatCardProps {
    title: string;
    value: number;
    change: number;
    changeLabel: string;
    icon: React.ElementType;
    type: string;
    signed?: boolean;
    accent?: boolean;
    loading?: boolean;
}

const StatCard = ({ title, value, change, changeLabel, icon: Icon, type, signed, accent, loading }: StatCardProps) => {
    const isFlat = change === 0;
    const up = change > 0;
    const isLoss = value < 0;

    const displayTitle = signed && isLoss ? "Net Loss" : title
    return (
        <div className={cn(
            "styled-shape rounded-lg shadow-md p-5 relative overflow-hidden hover:shadow-lg transition-all duration-200 cursor-default",
            accent ? "bg-[#C4A84C]" : "bg-card"
        )}>
            {accent && <div className="absolute inset-0 bg-linear-to-br from-[#C4A84C] via-[#B89840] to-[#8B6B2A]" />}
            <div className="relative">
                <div className="flex items-start justify-between mb-4">
                    <p className={cn("text-[10px] font-bold uppercase tracking-widest", accent ? "text-[#1A1815]/60" : "text-muted-foreground")}>
                        {displayTitle}
                    </p>
                    <div className={cn("p-2 styled-shape rounded-lg", accent ? "bg-[#1A1815]/12" : "bg-muted")}>
                        <Icon size={15} className={accent ? "text-[#1A1815]/70" : "text-muted-foreground"} />
                    </div>
                </div>

                {loading ? (
                    <>
                        <Skeleton className="h-8 w-32 mb-2 styled-shape rounded-lg" />
                        <Skeleton className="h-4 w-28 styled-shape rounded-lg" />
                    </>
                ) : (
                    <>
                        <p className={cn(
                            "text-2xl font-bold tracking-tight mb-2",
                            accent ? "text-[#1A1815]" : isLoss ? "text-red-500" : "text-foreground"
                        )} style={{ fontFamily: "var(--font-display)" }}>
                            {type === "currency" ? formatCurrency(value) : value}
                        </p>
                        <div className="flex items-center gap-1">
                            {isFlat ? (
                                <span className={cn("text-xs", accent ? "text-[#1A1815]/50" : "text-muted-foreground")}>
                                No change · {changeLabel}
                            </span>
                            ) : (
                                <>
                                    {up
                                        ? <ArrowUpRight size={13} className={accent ? "text-[#1A1815]/70" : "text-emerald-500"} />
                                        : <ArrowDownRight size={13} className="text-red-500" />}
                                    <span className={cn(
                                        "text-xs font-semibold",
                                        accent ? "text-[#1A1815]/80" : up ? "text-emerald-600" : "text-red-500"
                                    )}>
                                    {up ? "+" : ""}{change.toFixed(1)}%
                                </span>
                                    <span className={cn("text-xs", accent ? "text-[#1A1815]/50" : "text-muted-foreground")}>{changeLabel}</span>
                                </>
                            )}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
export default StatCard