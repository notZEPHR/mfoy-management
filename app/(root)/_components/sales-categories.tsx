'use client'

import SectionHeader from "@/components/section-header";
import {SALES_CATEGORY_DATA} from "@/constants/utils";

const SalesCategories = () => {
    return (
        <>
            <SectionHeader title="Sales by Category" subtitle="This month" />
            <div className="space-y-4 mt-1">
                {SALES_CATEGORY_DATA.map((item) => (
                    <div key={item.name}>
                        <div className="flex items-center justify-between text-xs mb-1.5">
                            <span className="text-foreground font-medium">{item.name}</span>
                            <span className="text-muted-foreground font-mono">{item.value}%</span>
                        </div>
                        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                            <div className="h-full rounded-full" style={{ width: `${item.value}%`, backgroundColor: item.color }} />
                        </div>
                    </div>
                ))}
            </div>
        </>
    )
}
export default SalesCategories
