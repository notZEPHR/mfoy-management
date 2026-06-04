'use client'

import Charts from "@/app/(root)/(workspace)/reports/_components/charts";
import {REVENUE_DATA} from "@/constants/utils";
import DownloadReportWrapper from "@/app/(root)/(workspace)/reports/_components/download-report-wrapper";

const ReportsWrapper = () => {
    return (
        <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Charts
                    type="BarChart"
                    data={REVENUE_DATA}
                    title="Annual Revenue & Profit"
                    subtitle="Full year breakdown"
                />
                <Charts
                    type="AreaChart"
                    data={REVENUE_DATA}
                    title="Expense Trend"
                    subtitle="Operating costs over time"
                />
            </div>

            <DownloadReportWrapper />
        </div>
    );
}
export default ReportsWrapper
