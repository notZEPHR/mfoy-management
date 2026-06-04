'use client'

import React from "react";

interface DataTableProps {
    headers: string[];
    children: React.ReactNode;
    pagination?: React.ReactNode;
    selectable?: boolean;
    allSelected?: boolean;
    onSelectAll?: (checked: boolean) => void;
}

const DataTable = ({ headers, children, pagination, selectable, allSelected, onSelectAll }: DataTableProps) => {
    return (
        <div className="flex flex-col gap-1">
            <div className="rounded-xl border border-border overflow-hidden">
                <div className="overflow-x-auto no-scrollbar">
                    <table className="w-full text-sm">
                        <thead>
                        <tr className="bg-muted/40 border-b border-border">
                            {selectable && (
                                <th className="px-4 py-3 w-10">
                                    <input
                                        type="checkbox"
                                        checked={allSelected}
                                        onChange={(e) => onSelectAll?.(e.target.checked)}
                                        className="accent-[#C4A84C] cursor-pointer"
                                    />
                                </th>
                            )}
                            {headers.map((h) => (
                                <th
                                    key={h}
                                    className="text-left px-4 py-3 text-[10px] font-bold text-muted-foreground uppercase tracking-widest whitespace-nowrap"
                                >
                                    {h}
                                </th>
                            ))}
                        </tr>
                        </thead>
                        <tbody className="divide-y divide-border bg-card">
                        {children}
                        </tbody>
                    </table>
                </div>
            </div>
            {pagination}
        </div>
    );
}
export default DataTable
