'use client'

import SectionHeader from "@/components/section-header";
import {Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis} from "recharts";
import CustomTooltip from "@/components/custom-tooltip";
import {WEEKLY_OCCUPANCY} from "@/constants/utils";

const OccupancyChart = () => {
    return (
        <>
            <SectionHeader title="Weekly Occupancy" subtitle="This week" />
            <ResponsiveContainer width="100%" height={190}>
                <BarChart data={WEEKLY_OCCUPANCY} margin={{ top: 0, right: 0, left: -20, bottom: 0 }} barSize={18}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} tickFormatter={(v: number) => `${v}%`} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="rate" name="rate" fill="#214079" radius={[3, 3, 0, 0]} />
                </BarChart>
            </ResponsiveContainer>
        </>
    )
}
export default OccupancyChart
