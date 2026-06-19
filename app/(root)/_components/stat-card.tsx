'use client'

import {cn, formatCurrency} from "@/lib/utils";
import React from "react";
import {ArrowDownRight, ArrowUpRight} from "lucide-react";

interface StatCardProps {
    title: string;
    value: string;
    change: number;
    changeLabel: string;
    icon: React.ElementType;
    type: string;
    accent?: boolean;
}

const StatCard = ({ title, value, change, changeLabel, icon: Icon, type, accent}: StatCardProps) => {
    const up = change >= 0;
    return (
        <div className={cn(
            "styled-shape rounded-lg shadow-md p-5 relative overflow-hidden hover:shadow-lg transition-all duration-200 cursor-default",
            accent ? "bg-[#C4A84C]" : "bg-card"
        )}>
            {accent && <div className="absolute inset-0 bg-linear-to-br from-[#C4A84C] via-[#B89840] to-[#8B6B2A]" />}
            <div className="relative">
                <div className="flex items-start justify-between mb-4">
                    <p className={cn("text-[10px] font-bold uppercase tracking-widest", accent ? "text-[#1A1815]/60" : "text-muted-foreground")}>{title}</p>
                    <div className={cn("p-2 styled-shape rounded-lg", accent ? "bg-[#1A1815]/12" : "bg-muted")}>
                        <Icon size={15} className={accent ? "text-[#1A1815]/70" : "text-muted-foreground"} />
                    </div>
                </div>
                <p className={cn("text-2xl font-bold tracking-tight mb-2", accent ? "text-[#1A1815]" : "text-foreground")} style={{ fontFamily: "var(--font-display)" }}>
                    {type === "currency" ? formatCurrency(value) : value}
                </p>
                <div className="flex items-center gap-1">
                    {up ? <ArrowUpRight size={13} className={accent ? "text-[#1A1815]/70" : "text-emerald-500"} /> : <ArrowDownRight size={13} className="text-red-500" />}
                    <span className={cn("text-xs font-semibold", accent ? "text-[#1A1815]/80" : up ? "text-emerald-600" : "text-red-500")}>
                        {up ? "+" : ""}{change}%
                    </span>
                    <span className={cn("text-xs", accent ? "text-[#1A1815]/50" : "text-muted-foreground")}>{changeLabel}</span>
                </div>
            </div>
        </div>
    );
}
export default StatCard
