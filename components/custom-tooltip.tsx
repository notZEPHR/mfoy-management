'use client'

import {formatCurrency} from "@/lib/utils";

interface CustomTooltipProps {
    active?: boolean;
    payload?: { name: string; value: number; color: string }[];
    label?: string;
}

const CustomTooltip = ({ active, payload, label }: CustomTooltipProps) => {
    if (!active || !payload?.length) return null;
    return (
        <div className="bg-card border border-border rounded-xl px-3.5 py-2.5 shadow-2xl text-xs">
            <p className="text-muted-foreground mb-1.5 font-medium">{label}</p>
            {payload.map((p, i) => (
                <p key={i} className="font-semibold" style={{ color: p.color }}>
                    {p.name}: {p.value > 999 ? formatCurrency(p.value) : p.value}{p.name === "rate" ? "%" : ""}
                </p>
            ))}
        </div>
    );
}
export default CustomTooltip
