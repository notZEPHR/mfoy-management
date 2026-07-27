'use client'

import { useState } from 'react'
import {formatCurrency, formatDate} from "@/lib/utils";
import SearchInput from "@/components/search-input";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger
} from "@/components/ui/dialog";
import {Button} from "@/components/ui/button";
import {CreditCard, Eye, Receipt} from "lucide-react";
import ExportButton from "@/components/export-button";
import InfoCard from "@/app/(root)/_components/info-card";
import DataTable from "@/app/(root)/_components/data-table";
import Pagination from "@/app/(root)/_components/pagination";
import { Badge } from "@/components/ui/badge";
import PaymentDialog from "@/app/(root)/(lodge)/payments/_components/payment-dialog";
import {useOrg} from "@/lib/context/org-context";
import {PaymentSkeleton} from "@/components/global-skeletons";
import {listPayments} from "@/lib/actions/lodge/payments/queries";
import { useQuery } from "@tanstack/react-query";
import {Skeleton} from "@/components/ui/skeleton";
import MonthFilter from "@/components/month-filter";
import {Roles} from "@/types/utils";

const PaymentsWrapper = () => {
    const [search, setSearch]           = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize]       = useState(10);
    const {isOrgSwitching, activeOrganization, isOrgLoading, role} = useOrg()
    const orgId = activeOrganization?.id

    const now = new Date()
    const [period, setPeriod] = useState<{ year: number, month: number }>({
        year: now.getFullYear(),
        month: now.getMonth() + 1,
    })

    const {data: payments = [], isLoading: loadingPayments, isFetching} = useQuery({
        queryKey: ["payments", orgId, period.year, period.month],
        queryFn: () => listPayments(period.year, period.month, role as Roles),
        enabled: !!orgId,
        staleTime: Infinity,
    })

    const isLoading = isOrgLoading || loadingPayments;

    const filtered = payments.filter((item) =>
        item.guestName.toLowerCase().includes(search.toLowerCase()) ||
        item.method.toLowerCase().includes(search.toLowerCase())
    );

    const totalPages     = Math.ceil(filtered.length / pageSize);
    const paginatedItems = filtered.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
    );

    if (isOrgSwitching) {
        return (
            <PaymentSkeleton />
        )
    }

    return (
        <div>
            <div className="flex flex-col md:flex-row gap-3 mb-5 items-stretch md:items-center">
                <SearchInput search={search} setSearch={setSearch} placeholder="Search payments..." />
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 no-scrollbar">
                    <MonthFilter
                        value={period}
                        onChange={(p) => { setPeriod(p); setCurrentPage(1); }}
                    />
                    <ExportButton
                        headers={["Date", "Guest", "Amount", "Method", "Handled by"]}
                        rows={payments.map((p) => [
                            p.date,
                            p.guestName,
                            p.amount,
                            p.method,
                            p.handledByName ?? "",
                        ])}
                        filename="all_payments"
                        sheetName="payments"
                    />
                </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 mb-5">
                <InfoCard label="Total Collected" value={formatCurrency(payments.reduce((sum, p) => sum + p.amount, 0))} color="text-emerald-500" loading={isLoading}/>
                <InfoCard label="Transactions" value={payments.length} color="text-foreground" loading={isLoading}/>
            </div>

            <DataTable
                headers={["Date", "Guest", "Amount", "Method", "Handled by", ""]}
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
                {(isLoading || isFetching) ? (
                    Array.from({ length: pageSize }).map((_, index) => (
                        <tr key={index}>
                            <td className="px-4 py-3.5"><Skeleton className="h-5 w-28" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="h-5 w-28" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="h-5 w-20" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="h-6 w-16 rounded-full" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="h-5 w-24" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="h-5 w-5" /></td>
                        </tr>
                    ))
                ) : (
                    paginatedItems.map((payment) => (
                        <tr key={payment.id} className="hover:bg-muted/20 transition-colors group">
                            <td className="px-4 py-3.5 text-xs text-muted-foreground whitespace-nowrap">{formatDate(new Date(payment.date))}</td>
                            <td className="px-4 py-3.5 text-sm font-semibold text-foreground">{payment.guestName}</td>
                            <td className="px-4 py-3.5 text-sm font-bold text-foreground">{formatCurrency(payment.amount)}</td>
                            <td className="px-4 py-3.5">
                                <Badge className={payment.method === "bank" ? "bg-primary/10 text-primary" : payment.method === "cash" ? "bg-emerald-500/10 text-emerald-600" : "muted"}>
                                    {payment.method}
                                </Badge>
                            </td>
                            <td className="px-4 py-3.5 text-sm text-foreground whitespace-nowrap">
                                {payment.handledByName ?? <span className="text-muted-foreground">—</span>}
                            </td>
                            <td className="px-4 py-3.5">
                                <div className="flex items-center gap-1 opacity:100 lg:opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Dialog>
                                        <DialogTrigger
                                            render={
                                                <Button variant="ghost" size="icon-sm" title="View details" className="dark:hover:bg-foreground/10 cursor-pointer">
                                                    <Eye size={12} />
                                                </Button>
                                            }
                                        />
                                        <DialogContent className="styled-shape rounded-lg">
                                            <DialogHeader className="flex flex-row gap-3 pt-3">
                                                <div className="w-10 h-10 bg-[#C4A84C]/15 styled-shape rounded-lg flex items-center justify-center">
                                                    <Receipt size={18} className="text-[#C4A84C]" />
                                                </div>
                                                <div className="leading-2">
                                                    <DialogTitle>Payment Receipt</DialogTitle>
                                                    <DialogDescription>{payment.id}</DialogDescription>
                                                </div>
                                            </DialogHeader>
                                            <PaymentDialog payment={payment}/>
                                        </DialogContent>
                                    </Dialog>
                                </div>
                            </td>
                        </tr>
                    ))
                )}
            </DataTable>

            {(filtered.length === 0 && !isLoading) && (
                <div className="text-center py-20">
                    <div className="w-14 h-14 bg-muted rounded-2xl flex items-center justify-center mx-auto mb-4">
                        <CreditCard size={22} className="text-muted-foreground" />
                    </div>
                    <p className="text-sm font-semibold text-foreground mb-1">No payments found</p>
                    <p className="text-xs text-muted-foreground">Try adjusting your search or filters</p>
                </div>
            )}
        </div>
    );
}
export default PaymentsWrapper
