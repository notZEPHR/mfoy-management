import SectionHeader from "@/components/section-header";
import {Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis} from "recharts";
import CustomTooltip from "@/components/custom-tooltip";

interface ChartProps {
    type: "BarChart" | "AreaChart";
    data: any[];
    title: string;
    subtitle: string;
}

const Charts = ({ type, data, title, subtitle }: ChartProps) => {
    const Chart = type === "BarChart" ? BarChart : AreaChart;
    const dataWithProfit = data.map((item) => ({
        ...item,
        profit: item.revenue - item.expenses,
    }))
    const newData = type === "BarChart" ? dataWithProfit : data;
    return (
        <div className="bg-card shadow-md styled-shape rounded-lg p-5">
            <SectionHeader title={title} subtitle={subtitle} />
            <ResponsiveContainer width="100%" height={220}>
                <Chart data={newData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                    {type === "AreaChart" && (
                        <defs>
                            <linearGradient id="gradExpR" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#8B6B3D" stopOpacity={0.25} />
                                <stop offset="95%" stopColor="#8B6B3D" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                    )}
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} tickFormatter={(v: number) => `$${(v / 1000).toFixed(0)}k`} />
                    <Tooltip content={<CustomTooltip />} />
                    {type === "BarChart" ? (
                        <>
                            <Bar dataKey="revenue" name="Revenue" fill="#214079" radius={[3, 3, 0, 0]} />
                            <Bar dataKey="profit" name="Profit" fill="#5C7A58" radius={[3, 3, 0, 0]} />
                        </>
                    ) : (
                        <Area type="monotone" dataKey="expenses" name="Expenses" stroke="#8B6B3D" strokeWidth={2} fill="url(#gradExpR)" />
                    )}
                </Chart>
            </ResponsiveContainer>
        </div>
    )
}
export default Charts
