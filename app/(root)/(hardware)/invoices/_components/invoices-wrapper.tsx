'use client'

import SearchInput from "@/components/search-input";
import FilterButton from "@/components/filter-button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger
} from "@/components/ui/dialog";
import {Button} from "@/components/ui/button";
import {Eye, FileText} from "lucide-react";
import {INVOICES} from "@/constants/utils";
import {formatCurrency, getMonthName} from "@/lib/utils";
import DataTable from "@/app/(root)/_components/data-table";
import Pagination from "@/app/(root)/_components/pagination";
import {useState} from "react";
import {useOrg} from "@/lib/context/org-context";
import {InvoicesSkeleton} from "@/components/global-skeletons";

const InvoicesWrapper = () => {
    const [search, setSearch] = useState("");
    const [months, setMonths] = useState<string[]>([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const {isOrgSwitching} = useOrg()

    const filtered = INVOICES.filter(item => {
        const matchSearch = item.client.toLowerCase().includes(search.toLowerCase())
        const matchMonth = months.length === 0 || months.includes(getMonthName(new Date(item.date).getMonth()))
        return matchSearch && matchMonth;
    });

    const totalPages = Math.ceil(filtered.length / pageSize);
    const paginatedItems = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    const handleMonthChange = (value: string[]) => {
        setMonths(value)
        setCurrentPage(1)
    }

    if (isOrgSwitching) {
        return (
            <InvoicesSkeleton/>
        )
    }

    return (
        <div>
            <div className="flex flex-col md:flex-row gap-3 mb-5 items-stretch md:items-center">
                <SearchInput search={search} setSearch={setSearch} placeholder="Search invoices..." />
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 no-scrollbar">
                    <FilterButton value={months} onChange={handleMonthChange}/>
                </div>
            </div>

            <DataTable
                headers={["Invoice", "Date", "Client", "Items", "Amount", "Due Date", ""]}
                pagination={
                    filtered.length > 0 && (
                        <Pagination
                            currentPage={currentPage}
                            totalPages={totalPages}
                            pageSize={pageSize}
                            totalItems={filtered.length}
                            onPageChange={setCurrentPage}
                            onPageSizeChange={setPageSize}
                        />
                    )
                }
            >
                {paginatedItems.map((invoice) => (
                    <tr key={invoice.id} className="hover:bg-muted/20 transition-colors group">
                        <td className="px-4 py-3.5 font-mono text-xs font-semibold text-foreground">{invoice.ref}</td>
                        <td className="px-4 py-3.5 text-xs text-muted-foreground whitespace-nowrap">{invoice.date}</td>
                        <td className="px-4 py-3.5 text-sm font-semibold text-foreground">{invoice.client}</td>
                        <td className="px-4 py-3.5 text-sm font-mono text-muted-foreground">{invoice.items}</td>
                        <td className="px-4 py-3.5 text-sm font-bold text-foreground">{formatCurrency(invoice.amount)}</td>
                        <td className="px-4 py-3.5 text-xs text-muted-foreground whitespace-nowrap">{invoice.due}</td>
                        <td className="px-4 py-3.5">
                            <div className="flex items-center gap-1 opacity:100 lg:opacity-0 group-hover:opacity-100 transition-opacity">
                                <Dialog>
                                    <DialogTrigger
                                        render={
                                            <Button variant="ghost" size="icon-sm" title="View Description" className="dark:hover:bg-foreground/10 cursor-pointer">
                                                <Eye size={12} />
                                            </Button>
                                        }
                                    />
                                    <DialogContent>
                                        <DialogHeader>
                                            <DialogTitle>Invoice</DialogTitle>
                                            <DialogDescription></DialogDescription>
                                        </DialogHeader>
                                    </DialogContent>
                                </Dialog>
                            </div>
                        </td>
                    </tr>
                ))}
            </DataTable>
            {filtered.length === 0 && (
                <div className="text-center py-20">
                    <div className="w-14 h-14 bg-muted rounded-2xl flex items-center justify-center mx-auto mb-4">
                        <FileText size={22} className="text-muted-foreground" />
                    </div>
                    <p className="text-sm font-semibold text-foreground mb-1">No invoices found</p>
                    <p className="text-xs text-muted-foreground">Try adjusting your search or filters</p>
                </div>
            )}
        </div>
    );
}
export default InvoicesWrapper
