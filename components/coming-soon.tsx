"use client";

import { Construction } from "lucide-react";

interface ComingSoonProps {
    title?: string;
    description?: string;
}

const ComingSoon = ({
                        title = "Coming soon",
                        description = "This page is under construction. Check back later.",
                    }: ComingSoonProps) => {
    return (
        <div className="flex flex-col items-center justify-center py-32 text-center">
            <div className="w-14 h-14 styled-shape rounded-lg bg-[#214079]/10 border border-[#214079]/20 flex items-center justify-center mb-5">
                <Construction size={22} className="text-[#214079]" />
            </div>
            <p className="text-sm font-semibold text-foreground mb-1.5">{title}</p>
            <p className="text-xs text-muted-foreground max-w-xs leading-relaxed">{description}</p>
        </div>
    );
};

export default ComingSoon;