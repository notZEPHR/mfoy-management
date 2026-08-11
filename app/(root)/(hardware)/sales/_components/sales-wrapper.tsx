'use client'

import { Button } from "@/components/ui/button";
import {
    ShoppingCart,
    CheckCircle,
    Clock,
    Plus,
    Upload,
    Edit2,
    Lock,
} from "lucide-react";
import InfoCard from "@/app/(root)/_components/info-card";
import {formatCurrency, formatDate, toDateInputValue} from "@/lib/utils";
import DataTable from "@/app/(root)/_components/data-table";
import { Badge } from "@/components/ui/badge";
import Pagination from "@/app/(root)/_components/pagination";
import { useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import SalesImportForm from "@/app/(root)/(hardware)/sales/_components/sales-import-form";
import ExportButton from "@/components/export-button";
import SalesForm from "@/app/(root)/(hardware)/sales/_components/sales-form";
import InvoicedSaleForm from "@/app/(root)/(hardware)/sales/_components/invoiced-sale-form";
import {cn} from "@/lib/utils";
import SearchInput from "@/components/search-input";
import {Measurements} from "@/types/utils";
import {useOrg} from "@/lib/context/org-context";
import {SalesSkeleton} from "@/components/global-skeletons";
import {useNetwork} from "@/components/providers/network-provider";
import {listSales} from "@/lib/actions/hardware/sales/queries";
import {Can} from "@/lib/permissions/client";
import { useQuery } from "@tanstack/react-query";
import {Skeleton} from "@/components/ui/skeleton";
import MonthFilter from "@/components/month-filter";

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
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize]       = useState(10);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [open, setOpen]               = useState(false);
    const [batch, setBatch]             = useState(false);
    const [importOpen, setImportOpen]   = useState(false);
    const [isFormComplete, setIsFormComplete] = useState<boolean>(false);
    const [isEditFormComplete, setIsEditFormComplete] = useState<boolean>(false);
    const [editSaleId, setEditSaleId] = useState<string | null>(null);
    const {isOrgSwitching, isOrgLoading, activeOrganization} = useOrg()
    const {isOnline} = useNetwork()

    const now = new Date()
    const [period, setPeriod] = useState<{ year: number, month: number }>({
        year: now.getFullYear(),
        month: now.getMonth() + 1,
    })

    const orgId = activeOrganization?.id
    const {data: sales = [], isLoading: loadingSales} = useQuery({
        queryKey: ['sales', orgId, period.year, period.month],
        queryFn: () => listSales(period.year, period.month),
        enabled: !!orgId,
        staleTime: 24 * 60 * 60 * 1000,
    })

    const isLoading = loadingSales || isOrgLoading

    const filtered = sales.filter((item) =>
        item?.productName?.toLowerCase().includes(search.toLowerCase()) ||
        item.status.toLowerCase().includes(search.toLowerCase())
    );

    const totalPages     = Math.ceil(filtered.length / pageSize);
    const paginatedItems = filtered.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
    );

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
    // const selectedSales = sales.filter((s) => selectedIds.has(s.id));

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
                    <MonthFilter
                        value={period}
                        onChange={(p) => { setPeriod(p); setCurrentPage(1); }}
                    />
                    <Dialog open={importOpen} onOpenChange={setImportOpen}>
                        <DialogTrigger
                            render={
                                <Button className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground styled-shape rounded-lg text-sm font-bold transition-colors cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm">
                                    <Upload size={14} /> Import
                                </Button>
                            }
                        />
                        <DialogContent className="styled-shape rounded-lg">
                            <DialogHeader className="flex flex-row gap-3 pt-3">
                                <div className="w-10 h-10 bg-[#214079]/15 styled-shape rounded-lg flex items-center justify-center">
                                    <Upload size={18} className="text-[#214079]" />
                                </div>
                                <div className="leading-2">
                                    <DialogTitle>Import Sales</DialogTitle>
                                    <DialogDescription>Add more than one sales at once</DialogDescription>
                                </div>
                            </DialogHeader>
                            <SalesImportForm onImported={() => setImportOpen(false)} />
                        </DialogContent>
                    </Dialog>

                    <ExportButton
                        headers={["Date", "Product", "Quantity", "Measurement", "Amount", "Status"]}
                        rows={sales.map((s) => [
                            s.date,
                            s.productName ?? "",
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

                <Dialog open={open} onOpenChange={(open) => {
                    setOpen(open)
                    if (!open) { setIsFormComplete(false); setBatch(false) }
                }}>
                    <Can resource="sales" action="create">
                        <DialogTrigger
                            render={
                                <Button disabled={!isOnline} className="flex items-center justify-center gap-2 px-4 py-2 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] styled-shape rounded-lg text-sm font-bold transition-colors shadow-sm md:ml-auto cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm">
                                    <Plus size={14} /> New Sale
                                </Button>
                            }
                        />
                    </Can>
                    <DialogContent className="styled-shape rounded-lg">
                        {!isFormComplete && (
                            <DialogHeader className="flex flex-row gap-3 pt-3">
                                <div className="w-10 h-10 bg-[#214079]/15 styled-shape rounded-lg flex items-center justify-center">
                                    <ShoppingCart size={18} className="text-[#214079]" />
                                </div>
                                <div className="leading-2">
                                    <DialogTitle>{batch ? "New sale & invoice" : "Add Sale"}</DialogTitle>
                                    <DialogDescription>{batch ? "Record a customer's purchase and generate its invoice" : "Record a single product sale"}</DialogDescription>
                                </div>
                            </DialogHeader>
                        )}
                        {/* The invoiced (batch) path needs invoice-create rights. */}
                        <Can resource="invoices" action="create">
                            {!isFormComplete && (
                                <div className="flex gap-1 bg-muted styled-shape rounded-lg p-1 mb-1">
                                    <button type="button" onClick={() => setBatch(false)} className={cn("flex-1 py-1.5 text-xs font-semibold styled-shape rounded-lg cursor-pointer transition-colors", !batch ? "bg-card shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground")}>Single sale</button>
                                    <button type="button" onClick={() => setBatch(true)} className={cn("flex-1 py-1.5 text-xs font-semibold styled-shape rounded-lg cursor-pointer transition-colors", batch ? "bg-card shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground")}>Batch / invoice</button>
                                </div>
                            )}
                        </Can>
                        {batch ? (
                            <InvoicedSaleForm
                                onCompleteChange={setIsFormComplete}
                                onClose={() => setOpen(false)}
                            />
                        ) : (
                            <SalesForm
                                mode="add"
                                onCompleteChange={setIsFormComplete}
                            />
                        )}
                    </DialogContent>
                </Dialog>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                <InfoCard label="Total Sales"     value={formatCurrency(sales.reduce((sum, s) => sum + s.total, 0))} loading={isLoading}/>
                <InfoCard label="Transactions"    value={sales.length} loading={isLoading}/>
                <InfoCard label="Avg Transaction" value={formatCurrency(sales.reduce((sum, s) => sum + s.total, 0) / sales.length)} loading={isLoading}/>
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
                {isLoading ? (
                    Array.from({ length: pageSize }).map((_, index) => (
                        <tr key={index}>
                            <td className="px-4 py-3.5"><Skeleton className="styled-shape rounded-lg h-5 w-5" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="styled-shape rounded-lg h-5 w-20" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="styled-shape rounded-lg h-5 w-24" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="styled-shape rounded-lg h-5 w-24" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="styled-shape rounded-lg h-5 w-10" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="styled-shape rounded-full h-6 w-16" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="styled-shape rounded-lg h-5 w-5" /></td>
                        </tr>
                    ))
                ) : (
                    paginatedItems.map((sale) => (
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
                            <td className="px-4 py-3.5 text-sm font-semibold text-foreground truncate">{sale.productName}</td>
                            <td className="px-4 py-3.5 text-sm font-mono text-muted-foreground truncate">{sale.quantity} {sale.measurement}</td>
                            <td className="px-4 py-3.5 text-sm font-bold text-foreground">{formatCurrency(sale.total)}</td>
                            <td className="px-4 py-3.5">
                                {sale.status === "completed" && <Badge className="bg-emerald-500/10 text-emerald-600"><CheckCircle size={9} />Completed</Badge>}
                                {sale.status === "pending"   && <Badge className="bg-amber-500/10 text-amber-600"><Clock size={9} />Pending</Badge>}
                            </td>
                            <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                                <div className="flex items-center gap-1 opacity:100 lg:opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Dialog open={editSaleId === sale.id} onOpenChange={(open) => {
                                        setEditSaleId(open ? sale.id : null)
                                        if (!open) {
                                            setIsEditFormComplete(false)
                                        }
                                    }}>
                                        {sale.invoiceId ? (
                                            <Button variant="ghost" size="icon-sm" title="On an invoice — void it to edit" disabled className="opacity-50 cursor-not-allowed">
                                                <Lock size={12} />
                                            </Button>
                                        ) : (
                                            <Can resource="sales" action="edit">
                                                <DialogTrigger
                                                    render={
                                                        <Button variant="ghost" size="icon-sm" title="Edit" className="dark:hover:bg-foreground/10 cursor-pointer">
                                                            <Edit2 size={12} />
                                                        </Button>
                                                    }
                                                />
                                            </Can>
                                        )}
                                        <DialogContent>
                                            {!isEditFormComplete && (
                                                <DialogHeader>
                                                    <DialogTitle>Edit Sale</DialogTitle>
                                                    <DialogDescription>Update sales details</DialogDescription>
                                                </DialogHeader>
                                            )}
                                            <SalesForm
                                                mode="edit"
                                                onCompleteChange={setIsEditFormComplete}
                                                onClose={() => {
                                                    setEditSaleId(null)
                                                    setIsEditFormComplete(false)
                                                }}
                                                defaultValues={
                                                    {
                                                        id: sale.id,
                                                        product: sale.inventoryItemId ?? "",
                                                        quantity: sale.quantity,
                                                        measurement: sale.measurement as Measurements,
                                                        date: toDateInputValue(sale.date),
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
                    ))
                )}
            </DataTable>

            {(filtered.length === 0 && !isLoading) && (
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