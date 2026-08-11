'use client'

import {useMemo, useState} from "react"
import {useMutation, useQuery, useQueryClient} from "@tanstack/react-query"
import {toast} from "sonner"
import SearchInput from "@/components/search-input"
import FilterButton from "@/components/filter-button"
import {Button} from "@/components/ui/button"
import {Spinner} from "@/components/ui/spinner"
import {Eye, FileText, CircleCheck, Trash2} from "lucide-react"
import {
    AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
    AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
 AlertDialogTrigger} from "@/components/ui/alert-dialog"
import {formatCurrency, formatDate, getMonthName, cn} from "@/lib/utils"
import DataTable from "@/app/(root)/_components/data-table"
import Pagination from "@/app/(root)/_components/pagination"
import InfoCard from "@/app/(root)/_components/info-card"
import {useOrg} from "@/lib/context/org-context"
import {Can} from "@/lib/permissions/client"
import {InvoicesSkeleton} from "@/components/global-skeletons"
import {deriveInvoiceStatus, type InvoiceStatus} from "@/lib/invoice"
import {listInvoicesAction} from "@/lib/actions/hardware/invoices/queries"
import {recordInvoicePayment, voidInvoiceAction} from "@/lib/actions/hardware/invoices/mutations"
import InvoicePreviewDialog from "./invoice-preview-dialog"
import {Skeleton} from "@/components/ui/skeleton";

const statusChip: Record<InvoiceStatus, {cls: string; label: string}> = {
    completed: {cls: "bg-emerald-500/10 text-emerald-600", label: "Paid"},
    pending: {cls: "bg-amber-500/10 text-amber-600", label: "Pending"},
    overdue: {cls: "bg-red-500/10 text-red-600", label: "Overdue"},
}

const InvoicesWrapper = () => {
    const [search, setSearch] = useState("")
    const [months, setMonths] = useState<string[]>([])
    const [currentPage, setCurrentPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [previewId, setPreviewId] = useState<string | null>(null)
    const [voidTarget, setVoidTarget] = useState<{id: string; invoiceNumber: string} | null>(null)
    const {isOrgSwitching, activeOrganization, isOrgLoading} = useOrg()
    const orgId = activeOrganization?.id
    const queryClient = useQueryClient()

    const {data: invoices = [], isLoading: loadingInvoices} = useQuery({
        queryKey: ["invoices", orgId],
        queryFn: () => listInvoicesAction(),
        enabled: !!orgId,
        staleTime: 60 * 1000,
    })

    console.log({invoices})

    const isLoading = loadingInvoices || isOrgLoading;

    const invalidate = () => {
        queryClient.invalidateQueries({queryKey: ["invoices", orgId]})
        queryClient.invalidateQueries({queryKey: ["sales", orgId]})
        queryClient.invalidateQueries({queryKey: ["activities", orgId]})
    }

    const {mutate: markPaid, isPending: marking} = useMutation({
        mutationFn: (id: string) => recordInvoicePayment(id),
        onSuccess: (res) => { toast.success(res.alreadyPaid ? "Invoice is already paid" : "Payment recorded"); invalidate() },
        onError: (e) => toast.error(e.message || "Failed to record payment"),
    })

    const {mutate: voidInv, isPending: voiding} = useMutation({
        mutationFn: (id: string) => voidInvoiceAction(id),
        onSuccess: () => { toast.success("Invoice voided"); setVoidTarget(null); invalidate() },
        onError: (e) => toast.error(e.message || "Failed to void invoice"),
    })

    // Derive each invoice's status once (paid / pending / overdue).
    const withStatus = useMemo(
        () => invoices.map((inv) => ({...inv, status: deriveInvoiceStatus(inv.anyPending, inv.dueDate)})),
        [invoices],
    )

    const filtered = withStatus.filter((inv) => {
        const matchSearch = inv.customerName.toLowerCase().includes(search.toLowerCase()) || inv.invoiceNumber.toLowerCase().includes(search.toLowerCase())
        const matchMonth = months.length === 0 || months.includes(getMonthName(new Date(inv.issueDate).getMonth()))
        return matchSearch && matchMonth
    })

    const totalInvoiced = withStatus.reduce((s, i) => s + i.totalAmount, 0)
    const outstanding = withStatus.filter((i) => i.status !== "completed").reduce((s, i) => s + i.totalAmount, 0)
    const overdueCount = withStatus.filter((i) => i.status === "overdue").length

    const totalPages = Math.ceil(filtered.length / pageSize)
    const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)

    if (isOrgSwitching) {
        return (
            <InvoicesSkeleton />
        )
    }

    return (
        <div>
            <div className="flex flex-col md:flex-row gap-3 mb-5 items-stretch md:items-center">
                <SearchInput search={search} setSearch={setSearch} placeholder="Search by customer or number..." />
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 no-scrollbar">
                    <FilterButton value={months} onChange={(v) => { setMonths(v); setCurrentPage(1) }} />
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                <InfoCard label="Total invoiced" value={formatCurrency(totalInvoiced)} loading={isLoading} />
                <InfoCard label="Outstanding" value={formatCurrency(outstanding)} loading={isLoading} />
                <InfoCard label="Overdue" value={overdueCount} loading={isLoading} />
            </div>

            <DataTable
                headers={["Invoice", "Date", "Customer", "Items", "Amount", "Due", "Status", ""]}
                pagination={filtered.length > 0 && (
                    <Pagination
                        currentPage={currentPage}
                        totalPages={totalPages}
                        pageSize={pageSize}
                        totalItems={filtered.length}
                        onPageChange={setCurrentPage}
                        onPageSizeChange={setPageSize}
                    />
                )}
            >
                {isLoading ? (
                    Array.from({ length: pageSize }).map((_, index) => (
                        <tr key={index}>
                            <td className="px-4 py-3.5"><Skeleton className="styled-shape rounded-lg h-5 w-20" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="styled-shape rounded-lg h-5 w-20" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="styled-shape rounded-lg h-5 w-24" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="styled-shape rounded-lg h-5 w-24" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="styled-shape rounded-lg h-5 w-10" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="styled-shape rounded-full h-6 w-16" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="styled-shape rounded-lg h-5 w-15" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="styled-shape rounded-lg h-5 w-5" /></td>
                        </tr>
                    ))
                ) : (
                    paginated.map((inv) => {
                        const chip = statusChip[inv.status]
                        return (
                            <tr key={inv.id} className="hover:bg-muted/20 transition-colors group">
                                <td className="px-4 py-3.5 font-mono text-xs font-semibold text-foreground">{inv.invoiceNumber}</td>
                                <td className="px-4 py-3.5 text-xs text-muted-foreground whitespace-nowrap">{formatDate(new Date(inv.issueDate))}</td>
                                <td className="px-4 py-3.5 text-sm font-semibold text-foreground">{inv.customerName}</td>
                                <td className="px-4 py-3.5 text-sm font-mono text-muted-foreground">{inv.itemCount}</td>
                                <td className="px-4 py-3.5 text-sm font-bold text-foreground">{formatCurrency(inv.totalAmount)}</td>
                                <td className="px-4 py-3.5 text-xs text-muted-foreground whitespace-nowrap">{formatDate(new Date(inv.dueDate))}</td>
                                <td className="px-4 py-3.5">
                                    <span className={cn("inline-flex text-[10px] font-semibold px-2 py-0.5 rounded-full", chip.cls)}>{chip.label}</span>
                                </td>
                                <td className="px-4 py-3.5">
                                    <div className="flex items-center gap-1 opacity:100 lg:opacity-0 group-hover:opacity-100 transition-opacity">
                                        <Button onClick={() => setPreviewId(inv.id)} variant="ghost" size="icon-sm" title="View invoice" className="dark:hover:bg-foreground/10 cursor-pointer">
                                            <Eye size={12} />
                                        </Button>
                                        {inv.status !== "completed" && (
                                            <Can resource="invoices" action="edit">
                                                <Button onClick={() => markPaid(inv.id)} disabled={marking} variant="ghost" size="icon-sm" title="Record payment" className="text-emerald-600 hover:bg-emerald-500/10 cursor-pointer">
                                                    <CircleCheck size={13} />
                                                </Button>
                                            </Can>
                                        )}
                                        <Can resource="invoices" action="delete">
                                            <Button onClick={() => setVoidTarget({id: inv.id, invoiceNumber: inv.invoiceNumber})} variant="ghost" size="icon-sm" title="Void invoice" className="text-destructive hover:bg-destructive/10 cursor-pointer">
                                                <Trash2 size={12} />
                                            </Button>
                                        </Can>
                                    </div>
                                </td>
                            </tr>
                        )
                    })
                )}
            </DataTable>

            {(filtered.length === 0 && !isLoading) && (
                <div className="text-center py-20">
                    <div className="w-14 h-14 bg-muted rounded-2xl flex items-center justify-center mx-auto mb-4">
                        <FileText size={22} className="text-muted-foreground" />
                    </div>
                    <p className="text-sm font-semibold text-foreground mb-1">No invoices found</p>
                    <p className="text-xs text-muted-foreground">Generate one from a batch sale on the Sales page.</p>
                </div>
            )}

            <InvoicePreviewDialog invoiceId={previewId} open={!!previewId} onOpenChange={(o) => !o && setPreviewId(null)} />

            <AlertDialog open={!!voidTarget} onOpenChange={(o) => !o && setVoidTarget(null)}>
                <AlertDialogTrigger className="hidden" />
                <AlertDialogContent className="styled-shape rounded-lg">
                    <AlertDialogHeader>
                        <AlertDialogTitle>Void {voidTarget?.invoiceNumber}?</AlertDialogTitle>
                        <AlertDialogDescription>The invoice is cancelled and its sales are freed (they stay recorded). This can&apos;t be undone.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={voiding} className="cursor-pointer styled-shape rounded-lg">Cancel</AlertDialogCancel>
                        <Button onClick={() => voidTarget && voidInv(voidTarget.id)} disabled={voiding} className="bg-destructive text-white hover:bg-destructive/90 cursor-pointer styled-shape rounded-lg">
                            {voiding ? <Spinner className="h-4 w-4" /> : "Void invoice"}
                        </Button>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}

export default InvoicesWrapper
