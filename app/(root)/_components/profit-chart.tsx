'use client'

import {Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis} from "recharts";
import SectionHeader from "@/components/section-header";
import CustomTooltip from "@/components/custom-tooltip";
import {getRevenueExpenseChart} from "@/lib/actions/dashboard/queries";
import { useQuery } from "@tanstack/react-query";
import { TrendingUp } from "lucide-react";
import {LineChartSkeleton} from "@/components/global-skeletons";
import {useOrg} from "@/lib/context/org-context";
import {OrgType, Roles} from "@/types/utils";

const ProfitChart = ({ orgType, orgId }: { orgType: string, orgId?: string }) => {
    const {isOrgLoading, role} = useOrg()

    const isHardware = orgType === "hardware";

    const {data: chartData = [], isLoading: loadingChartData} = useQuery({
        queryKey: ["revenue-expense-chart", orgId, orgType],
        queryFn: () => getRevenueExpenseChart(orgType as OrgType, role as Roles),
        enabled: !!orgId,
        staleTime: 30 * 60 * 1000,
    })

    const dataWithProfit = chartData.map((item) => ({
        ...item,
        profit: item.revenue - item.expenses,
    }))

    const hasData = dataWithProfit.some(
        (d) => d.revenue !== 0 || d.expenses !== 0
    )

    const isLoading = isOrgLoading || loadingChartData;

    return (
        <div className="lg:col-span-2 bg-card shadow-md styled-shape rounded-lg p-5">
            <SectionHeader title="Profit Overview" subtitle={`${isHardware ? "Sales & margin" : "Bookings & revenue"} — last 12 months`} />

            {isLoading ? (
                <LineChartSkeleton/>
            ) : !hasData ? (
                <div style={{ height: 210 }} className="flex flex-col items-center justify-center text-center">
                    <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center mb-3">
                        <TrendingUp size={20} className="text-muted-foreground" />
                    </div>
                    <p className="text-sm font-semibold text-foreground mb-1">No financial data yet</p>
                    <p className="text-xs text-muted-foreground">
                        {isHardware ? "Record sales and expenses" : "Record payments and expenses"} to see your trends here
                    </p>
                </div>
            ) : (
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
            )}
        </div>
    )
}
export default ProfitChart
