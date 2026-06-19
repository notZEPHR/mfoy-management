'use client'

import {Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis} from "recharts";
import {REVENUE_DATA} from "@/constants/utils";
import SectionHeader from "@/components/section-header";
import CustomTooltip from "@/components/custom-tooltip";

const ProfitChart = ({ orgType }: { orgType: string }) => {
    const isHardware = orgType === "hardware";

    const dataWithProfit = REVENUE_DATA.map((item) => ({
        ...item,
        profit: item.revenue - item.expenses,
    }))

    return (
        <div className="lg:col-span-2 bg-card shadow-md styled-shape rounded-lg p-5">
            <SectionHeader title="Profit Overview" subtitle={`${isHardware ? "Sales & margin" : "Bookings & revenue"} — last 12 months`} />
            <ResponsiveContainer width="100%" height={210}>
                <AreaChart data={dataWithProfit} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                    <defs>
                        <linearGradient id="gradRev" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#C4A84C" stopOpacity={0.25} />
                            <stop offset="95%" stopColor="#C4A84C" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="gradExp" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#5C7A58" stopOpacity={0.18} />
                            <stop offset="95%" stopColor="#5C7A58" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="gradProfit" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#4A90D9" stopOpacity={0.18} />
                            <stop offset="95%" stopColor="#4A90D9" stopOpacity={0} />
                        </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} tickFormatter={(v: number) => `$${(v / 1000).toFixed(0)}k`} />
                    <Tooltip content={<CustomTooltip />} />
                    <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#C4A84C" strokeWidth={2} fill="url(#gradRev)" />
                    <Area type="monotone" dataKey="expenses" name="Expenses" stroke="#5C7A58" strokeWidth={1.5} fill="url(#gradExp)" />
                    <Area type="monotone" dataKey="profit" name="Profit" stroke="#4A90D9" strokeWidth={1.5} fill="url(#gradProfit)" />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    )
}
export default ProfitChart
