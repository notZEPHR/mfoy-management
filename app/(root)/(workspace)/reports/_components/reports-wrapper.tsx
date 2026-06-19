'use client'

import Charts from "./charts";
import {REVENUE_DATA} from "@/constants/utils";
import DownloadReportWrapper from "./download-report-wrapper";
import {useOrg} from "@/lib/context/org-context";
import {ReportSkeleton} from "@/components/global-skeletons";

const ReportsWrapper = () => {
    const {isOrgSwitching} = useOrg()

    if (isOrgSwitching) {
        return (
            <ReportSkeleton />
        )
    };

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
