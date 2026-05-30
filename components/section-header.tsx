'use client'

import Link from "next/link";

interface SectionHeaderProps {
    title: string;
    subtitle?: string;
    action?:boolean;
}

const SectionHeader = ({ title, subtitle, action }: SectionHeaderProps) => {
    return (
        <div className="flex items-start justify-between mb-6">
            <div>
                <h2 className="text-sm font-semibold text-foreground">{title}</h2>
                {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
            </div>
            {action && <Link href="/" className="text-xs text-[#C4A84C] hover:text-[#8B7235] font-semibold transition-colors">View all →</Link>}
        </div>
    )
}
export default SectionHeader
