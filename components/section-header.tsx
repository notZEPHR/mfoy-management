'use client'

import { Route } from "next";
import Link from "next/link";

interface SectionHeaderProps {
    title: string;
    subtitle?: string;
    action?: string;
}

const SectionHeader = ({ title, subtitle, action }: SectionHeaderProps) => {
    return (
        <div className="flex items-start justify-between mb-6">
            <div>
                <h2 className="text-sm font-semibold text-foreground">{title}</h2>
                {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
            </div>
            {action && <Link href={`/${action}` as Route} className="text-xs text-[#214079] hover:text-[#3D5A8B] font-semibold transition-colors">View all →</Link>}
        </div>
    )
}
export default SectionHeader
