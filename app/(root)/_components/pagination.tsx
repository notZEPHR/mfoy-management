'use client'

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";

interface PaginationProps {
    currentPage: number;
    totalPages: number;
    pageSize: number;
    totalItems: number;
    onPageChange: (page: number) => void;
    onPageSizeChange: (size: number) => void;
}

const Pagination = ({
    currentPage,
    totalPages,
    pageSize,
    totalItems,
    onPageChange,
    onPageSizeChange
}: PaginationProps) => {
    const startItem = (currentPage - 1) * pageSize + 1;
    const endItem = Math.min(currentPage * pageSize, totalItems);

    return (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-4 px-2">
            <div className="flex items-center gap-2 order-2 sm:order-1">
                <p className="text-xs text-muted-foreground whitespace-nowrap">
                    Showing <span className="font-semibold text-foreground">{totalItems === 0 ? 0 : startItem}</span> to <span className="font-semibold text-foreground">{endItem}</span> of <span className="font-semibold text-foreground">{totalItems}</span> items
                </p>
                <div className="h-4 w-[1px] bg-border mx-1 hidden sm:block" />
                <div className="flex items-center gap-2">
                    <p className="text-xs text-muted-foreground whitespace-nowrap hidden sm:block">Rows per page</p>
                    <select
                        value={pageSize}
                        onChange={(e) => onPageSizeChange(Number(e.target.value))}
                        className="bg-muted/50 border border-border rounded-lg text-xs font-medium px-2 py-1 outline-none cursor-pointer hover:bg-muted transition-colors"
                    >
                        {[10, 20, 30, 40, 50].map((size) => (
                            <option key={size} value={size}>
                                {size}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            <div className="flex items-center gap-1.5 order-1 sm:order-2">
                <Button
                    variant="outline"
                    size="icon-sm"
                    onClick={() => onPageChange(1)}
                    disabled={currentPage === 1}
                    className="hidden sm:flex"
                >
                    <ChevronsLeft size={14} />
                </Button>
                <Button
                    variant="outline"
                    size="icon-sm"
                    onClick={() => onPageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                >
                    <ChevronLeft size={14} />
                </Button>
                
                <div className="flex items-center px-3 py-1 bg-muted/50 border border-border rounded-lg mx-1">
                    <span className="text-xs font-bold text-foreground">
                        {currentPage} <span className="text-muted-foreground font-normal mx-1">of</span> {totalPages || 1}
                    </span>
                </div>

                <Button
                    variant="outline"
                    size="icon-sm"
                    onClick={() => onPageChange(currentPage + 1)}
                    disabled={currentPage === totalPages || totalPages === 0}
                >
                    <ChevronRight size={14} />
                </Button>
                <Button
                    variant="outline"
                    size="icon-sm"
                    onClick={() => onPageChange(totalPages)}
                    disabled={currentPage === totalPages || totalPages === 0}
                    className="hidden sm:flex"
                >
                    <ChevronsRight size={14} />
                </Button>
            </div>
        </div>
    );
};

export default Pagination;
