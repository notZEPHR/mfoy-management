import StatCard from "@/app/(root)/_components/stat-card";
import {getStats} from "@/constants/utils";
import { organization } from "@/drizzle/schema"
import { InferSelectModel } from "drizzle-orm"

export type Organization = InferSelectModel<typeof organization>

const StatsCardWrapper = ({ org }: { org: Organization }) => {
    const stats = getStats(org.type)
    return (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {stats?.map((s) => <StatCard key={s.title} {...s} />)}
        </div>
    )
}
export default StatsCardWrapper
