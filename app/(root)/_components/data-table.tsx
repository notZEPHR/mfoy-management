'use client'

import React from "react";

interface DataTableProps {
    headers: string[];
    children: React.ReactNode;
    pagination?: React.ReactNode;
}

const DataTable = ({ headers, children, pagination }: DataTableProps) => {
    return (
        <div className="flex flex-col gap-1">
            <div className="rounded-xl border border-border overflow-hidden">
                <div className="overflow-x-auto no-scrollbar">
                    <table className="w-full text-sm">
                        <thead>
                        <tr className="bg-muted/40 border-b border-border">
                            {headers.map((h) => (
                                <th key={h} className="text-left px-4 py-3 text-[10px] font-bold text-muted-foreground uppercase tracking-widest whitespace-nowrap">{h}</th>
                            ))}
                        </tr>
                        </thead>
                        <tbody className="divide-y divide-border bg-card">{children}</tbody>
                    </table>
                </div>
            </div>
            {pagination}
        </div>
    );
}
export default DataTable
