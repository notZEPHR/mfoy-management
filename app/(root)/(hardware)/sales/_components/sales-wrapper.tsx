'use client'

import { Button } from "@/components/ui/button";
import {
    ShoppingCart,
    CheckCircle,
    Clock,
    Plus,
    Upload,
    Edit2,
} from "lucide-react";
import InfoCard from "@/app/(root)/_components/info-card";
import { formatCurrency, formatDate, getMonthName } from "@/lib/utils";
import { SALES_TRANSACTIONS } from "@/constants/utils";
import DataTable from "@/app/(root)/_components/data-table";
import { Badge } from "@/components/ui/badge";
import Pagination from "@/app/(root)/_components/pagination";
import { useState } from "react";
import FilterButton from "@/components/filter-button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import ImportForm from "@/app/(root)/_components/import-form";
import ExportButton from "@/components/export-button";
import SalesForm from "@/app/(root)/(hardware)/sales/_components/sales-form";
import SearchInput from "@/components/search-input";
import {Measurements} from "@/types/utils";
import {useOrg} from "@/lib/context/org-context";
import {SalesSkeleton} from "@/components/global-skeletons";
import {useNetwork} from "@/components/providers/network-provider";

// const BUSINESS_DEFAULTS: Invoice["business"] = {
//     name:        "Biashara Systems Ltd",
//     address:     "Plot 42, Samora Avenue, Dar es Salaam",
//     tin:         "123-456-789",
//     email:       "accounts@biashara.co.tz",
//     bankName:    "CRDB Bank",
//     bankAccount: "0150396749600",
// };

const SalesWrapper = () => {
    const [search, setSearch]           = useState("");
    const [months, setMonths]           = useState<string[]>([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize]       = useState(10);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const {isOrgSwitching} = useOrg()
    const {isOnline} = useNetwork()

    const filtered = SALES_TRANSACTIONS.filter((item) => {
        const matchSearch =
            item.product.toLowerCase().includes(search.toLowerCase()) ||
            item.payment.toLowerCase().includes(search.toLowerCase()) ||
            item.status.toLowerCase().includes(search.toLowerCase());
        const matchMonth =
            months.length === 0 ||
            months.includes(getMonthName(new Date(item.date).getMonth()));
        return matchSearch && matchMonth;
    });

    const totalPages     = Math.ceil(filtered.length / pageSize);
    const paginatedItems = filtered.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
    );

    const handleMonthChange = (value: string[]) => {
        setMonths(value);
        setCurrentPage(1);
    };

    const toggleRow = (id: string) => {
        setSelectedIds((prev) => {
            const next = new Set(prev);
            next.has(id) ? next.delete(id) : next.add(id);
            return next;
        });
    };

    const allOnPageSelected =
        paginatedItems.length > 0 &&
        paginatedItems.every((s) => selectedIds.has(s.id));

    const toggleSelectAll = (checked: boolean) => {
        setSelectedIds((prev) => {
            const next = new Set(prev);
            paginatedItems.forEach((s) =>
                checked ? next.add(s.id) : next.delete(s.id)
            );
            return next;
        });
    };

    // const clearSelection = () => setSelectedIds(new Set());
    //
    // const selectedSales = SALES_TRANSACTIONS.filter((s) => selectedIds.has(s.id));

    // const buildMultiInvoice = (): Invoice => ({
    //     number:       `INV-${Date.now()}`,
    //     issueDate:    new Date().toISOString(),
    //     dueDate:      new Date().toISOString(),
    //     paymentTerms: "Due on receipt",
    //     status:       "Unpaid",
    //     business:     BUSINESS_DEFAULTS,
    //     items: selectedSales.map((s) => ({
    //         name:      s.product,
    //         sku:       s.ref,
    //         qty:       s.quantity,
    //         unitPrice: s.total / s.quantity,
    //     })),
    //     taxRate: 0.18,
    // });

    if (isOrgSwitching) {
        return (
            <SalesSkeleton/>
        )
    }

    return (
        <div>
            <div className="flex flex-col md:flex-row gap-3 mb-5 items-stretch md:items-center">
                <SearchInput search={search} setSearch={setSearch} placeholder="Search sales..." />
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 no-scrollbar">
                    <FilterButton value={months} onChange={handleMonthChange} />
                    <Dialog>
                        <DialogTrigger
                            render={
                                <Button className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground rounded-lg text-sm font-bold transition-colors cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm">
                                    <Upload size={14} /> Import
                                </Button>
                            }
                        />
                        <DialogContent>
                            <DialogHeader className="flex flex-row gap-3 pt-3">
                                <div className="w-10 h-10 bg-[#214079]/15 rounded-lg flex items-center justify-center">
                                    <Upload size={18} className="text-[#214079]" />
                                </div>
                                <div className="leading-2">
                                    <DialogTitle>Import Sales</DialogTitle>
                                    <DialogDescription>Add more than one sales at once</DialogDescription>
                                </div>
                            </DialogHeader>
                            <ImportForm
                                headers={["Date", "Product", "Quantity", "Measurement", "Amount", "Status"]}
                                fileName="sales_import_template"
                                sheetName="sales"
                            />
                        </DialogContent>
                    </Dialog>

                    <ExportButton
                        headers={["Date", "Product", "Quantity", "Measurement", "Amount", "Status"]}
                        rows={SALES_TRANSACTIONS.map((s) => [
                            s.date,
                            s.product,
                            s.quantity,
                            s.measurement,
                            s.total,
                            s.status,
                        ])}
                        filename="all_sales"
                        sheetName="sales"
                    />

                    {/*{selectedIds.size > 0 && (*/}
                    {/*    <InvoiceDownloadButton*/}
                    {/*        invoice={buildMultiInvoice()}*/}
                    {/*        onDownloaded={clearSelection}*/}
                    {/*        trigger={*/}
                    {/*            <Button className="flex w-full items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground rounded-lg text-sm font-bold transition-colors cursor-pointer">*/}
                    {/*                <FileText size={14} />*/}
                    {/*                Invoice ({selectedIds.size})*/}
                    {/*            </Button>*/}
                    {/*        }*/}
                    {/*    />*/}
                    {/*)}*/}
                </div>

                <Dialog>
                    <DialogTrigger
                        render={
                            <Button disabled={!isOnline} className="flex items-center justify-center gap-2 px-4 py-2 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] rounded-lg text-sm font-bold transition-colors shadow-sm md:ml-auto cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm">
                                <Plus size={14} /> New Sale
                            </Button>
                        }
                    />
                    <DialogContent>
                        <DialogHeader className="flex flex-row gap-3 pt-3">
                            <div className="w-10 h-10 bg-[#214079]/15 rounded-lg flex items-center justify-center">
                                <ShoppingCart size={18} className="text-[#214079]" />
                            </div>
                            <div className="leading-2">
                                <DialogTitle>Add Sale</DialogTitle>
                                <DialogDescription>Add and manage sales</DialogDescription>
                            </div>
                        </DialogHeader>
                        <SalesForm mode="add" />
                    </DialogContent>
                </Dialog>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                <InfoCard label="Total Sales"     value={formatCurrency(SALES_TRANSACTIONS.reduce((sum, s) => sum + s.total, 0))} />
                <InfoCard label="Transactions"    value={SALES_TRANSACTIONS.length} />
                <InfoCard label="Avg Transaction" value={formatCurrency(SALES_TRANSACTIONS.reduce((sum, s) => sum + s.total, 0) / SALES_TRANSACTIONS.length)} />
            </div>

            <DataTable
                headers={["Date", "Product", "Quantity", "Amount", "Status", ""]}
                selectable
                allSelected={allOnPageSelected}
                onSelectAll={toggleSelectAll}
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
                {paginatedItems.map((sale) => (
                    <tr
                        key={sale.id}
                        onClick={() => toggleRow(sale.id)}
                        className={`hover:bg-muted/20 transition-colors group cursor-pointer ${
                            selectedIds.has(sale.id) ? "bg-muted/30" : ""
                        }`}
                    >
                        <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                            <input
                                type="checkbox"
                                checked={selectedIds.has(sale.id)}
                                onChange={() => toggleRow(sale.id)}
                                className="accent-[#214079] cursor-pointer"
                            />
                        </td>
                        <td className="px-4 py-3.5 text-xs text-muted-foreground whitespace-nowrap">{formatDate(new Date(sale.date))}</td>
                        <td className="px-4 py-3.5 text-sm font-semibold text-foreground truncate">{sale.product}</td>
                        <td className="px-4 py-3.5 text-sm font-mono text-muted-foreground truncate">{sale.quantity} {sale.measurement}</td>
                        <td className="px-4 py-3.5 text-sm font-bold text-foreground">{formatCurrency(sale.total)}</td>
                        <td className="px-4 py-3.5">
                            {sale.status === "completed" && <Badge className="bg-emerald-500/10 text-emerald-600"><CheckCircle size={9} />Completed</Badge>}
                            {sale.status === "pending"   && <Badge className="bg-amber-500/10 text-amber-600"><Clock size={9} />Pending</Badge>}
                        </td>
                        <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <Dialog>
                                    <DialogTrigger
                                        render={
                                            <Button variant="ghost" size="icon-sm" title="Edit" className="dark:hover:bg-foreground/10 cursor-pointer">
                                                <Edit2 size={12} />
                                            </Button>
                                        }
                                    />
                                    <DialogContent>
                                        <DialogHeader>
                                            <DialogTitle>Add Supplier</DialogTitle>
                                            <DialogDescription>Add and manage suppliers</DialogDescription>
                                        </DialogHeader>
                                        <SalesForm
                                            mode="edit"
                                            defaultValues={
                                                {
                                                    id: sale.id,
                                                    product: sale.product,
                                                    quantity: sale.quantity,
                                                    measurement: sale.measurement as Measurements,
                                                    // total: sale.total,
                                                    date: sale.date,
                                                    status: sale.status,
                                                }
                                            }
                                        />
                                    </DialogContent>
                                </Dialog>
                                {/*<InvoiceDownloadButton*/}
                                {/*    invoice={{*/}
                                {/*        number:       sale.id,*/}
                                {/*        issueDate:    sale.date,*/}
                                {/*        dueDate:      sale.date,*/}
                                {/*        paymentTerms: "Due on receipt",*/}
                                {/*        status:       sale.status === "completed" ? "Paid" : "Unpaid",*/}
                                {/*        business:     BUSINESS_DEFAULTS,*/}
                                {/*        items: [{*/}
                                {/*            name:      sale.product,*/}
                                {/*            sku:       sale.sku,*/}
                                {/*            qty:       sale.quantity,*/}
                                {/*            unitPrice: sale.total / sale.quantity,*/}
                                {/*        }],*/}
                                {/*        taxRate: 0.18,*/}
                                {/*    }}*/}
                                {/*/>*/}
                            </div>
                        </td>
                    </tr>
                ))}
            </DataTable>

            {filtered.length === 0 && (
                <div className="text-center py-20">
                    <div className="w-14 h-14 bg-muted rounded-2xl flex items-center justify-center mx-auto mb-4">
                        <ShoppingCart size={22} className="text-muted-foreground" />
                    </div>
                    <p className="text-sm font-semibold text-foreground mb-1">No sales found</p>
                    <p className="text-xs text-muted-foreground">Try adjusting your search or filters</p>
                </div>
            )}
        </div>
    );
};

export default SalesWrapper;