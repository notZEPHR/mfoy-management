'use client'
import {Can} from "@/lib/permissions/client"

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
import {Receipt, Eye, Plus, Upload, Edit2, Trash2} from "lucide-react";
import ExpenseImportForm from "@/app/(root)/(hardware)/expenses/_components/expense-import-form";
import ExportButton from "@/components/export-button";
import InfoCard from "@/app/(root)/_components/info-card";
import {cn, formatCurrency, formatDate, toDateInputValue} from "@/lib/utils";
import Pagination from "@/app/(root)/_components/pagination";
import {useState} from "react";
import DataTable from "@/app/(root)/_components/data-table";
import ExpenseForm from "@/app/(root)/(hardware)/expenses/_components/expense-form";
import {Textarea} from "@/components/ui/textarea";
import {useOrg} from "@/lib/context/org-context";
import {ExpensesSkeleton} from "@/components/global-skeletons";
import {useNetwork} from "@/components/providers/network-provider";
import {ExpenseType} from "@/types/utils";
import {listExpenses} from "@/lib/actions/expenses/queries";
import {useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {Skeleton} from "@/components/ui/skeleton";
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger
} from "@/components/ui/alert-dialog";
import {Spinner} from "@/components/ui/spinner";
import {deleteExpense} from "@/lib/actions/expenses/mutations";
import { toast } from "sonner";
import MonthFilter from "@/components/month-filter";

const ExpensesWrapper = () => {
    const [search, setSearch] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [isFormComplete, setIsFormComplete] = useState<boolean>(false);
    const [isEditFormComplete, setIsEditFormComplete] = useState<boolean>(false);
    const [dialog, setDialog] = useState(false);
    const [importOpen, setImportOpen] = useState(false);
    const [editExpenseId, setEditExpenseId] = useState<string | null>(null);
    const [deleteExpenseId, setDeleteExpenseId] = useState<string | undefined>(undefined)
    const {isOrgSwitching, isOrgLoading, activeOrganization} = useOrg()
    const {isOnline} = useNetwork()

    const now = new Date()
    const [period, setPeriod] = useState<{ year: number, month: number }>({
        year: now.getFullYear(),
        month: now.getMonth() + 1,
    })

    const orgId = activeOrganization?.id;
    const {data: expenses = [], isLoading: loadingExpenses} = useQuery({
        queryKey: ["expenses", orgId, period.year, period.month],
        queryFn: () => listExpenses(period.year, period.month),
        enabled: !!orgId,
        staleTime: Infinity,
    })

    const isLoading = isOrgLoading || loadingExpenses;

    const filtered = expenses.filter(item =>
        item.receiver?.toLowerCase().includes(search.toLowerCase()) ||
        item.supplierName?.toLowerCase().includes(search.toLowerCase()) ||
        item.employeeName?.toLowerCase().includes(search.toLowerCase()) ||
        item.type.toLowerCase().includes(search.toLowerCase())
    );

    const totalPages = Math.ceil(filtered.length / pageSize);
    const paginatedItems = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    const queryClient = useQueryClient()
    const {mutate: deleteExpenseMutation, isPending: deletingExpense} = useMutation({
        mutationKey: ["delete-expense"],
        mutationFn: (expenseId?: string) => deleteExpense(expenseId),
        onMutate: () => {
            const toastId = toast.loading("Deleting expense...")
            return {toastId}
        },
        onSuccess: (_data, _values, context) => {
            toast.dismiss(context?.toastId)
            setDeleteExpenseId(undefined)
            toast.success("Expense deleted successfully.")
            queryClient.invalidateQueries({queryKey: ["expenses", orgId]})
            queryClient.invalidateQueries({queryKey: ["activities", orgId]})
        },
        onError: (_error, _values, context) => {
            toast.dismiss(context?.toastId)
        },
    })

    if (isOrgSwitching) {
        return (
            <ExpensesSkeleton/>
        )
    }

    return (
        <div>
            <div className="flex flex-col md:flex-row gap-3 mb-5 items-stretch md:items-center">
                <SearchInput search={search} setSearch={setSearch} placeholder="Search expenses..." />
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
                                    <DialogTitle>Import Expenses</DialogTitle>
                                    <DialogDescription>Add more than one expense at once</DialogDescription>
                                </div>
                            </DialogHeader>
                            <ExpenseImportForm orgType="hardware" onImported={() => setImportOpen(false)} />
                        </DialogContent>
                    </Dialog>
                    <ExportButton
                        headers={["Date", "Type", "Receiver", "Amount", "Description"]}
                        rows={expenses.map(s => [
                            s.date,
                            s.type,
                            s.receiver ? s.receiver : s.supplierName ? s.supplierName : s.employeeName ?? "",
                            s.amount,
                            s.description ?? "No description provided.",
                        ])}
                        filename="all_expenses"
                        sheetName="expenses"
                    />
                </div>
                <Dialog open={dialog} onOpenChange={(open) => {
                    setDialog(open)
                    if (!open) setIsFormComplete(false)
                }}>
                    <Can resource="expenses" action="create">
                        <DialogTrigger
                            render={
                                <Button disabled={!isOnline} className="flex items-center justify-center gap-2 px-4 py-2 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] styled-shape rounded-lg text-sm font-bold transition-colors shadow-sm md:ml-auto cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm">
                                    <Plus size={14} /> New Expense
                                </Button>
                            }
                        />
                    </Can>
                    <DialogContent className="styled-shape rounded-lg">
                        {!isFormComplete && (
                            <DialogHeader className="flex flex-row gap-3 pt-3">
                                <div className="w-10 h-10 bg-[#214079]/15 styled-shape rounded-lg flex items-center justify-center">
                                    <Receipt size={18} className="text-[#214079]" />
                                </div>
                                <div className="leading-2">
                                    <DialogTitle>Add Expense</DialogTitle>
                                    <DialogDescription>Add and manage expenses</DialogDescription>
                                </div>
                            </DialogHeader>
                        )}
                        <ExpenseForm
                            mode="add"
                            orgType="hardware"
                            onCompleteChange={setIsFormComplete}
                            onClose={() => setDialog(false)}
                        />
                    </DialogContent>
                </Dialog>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-5">
                <InfoCard label="Total Expenses" value={formatCurrency(expenses.reduce((sum, s) => sum + s.amount, 0))} loading={isLoading}/>
                <InfoCard label="Transactions" value={expenses.length} loading={isLoading}/>
                <InfoCard label="Avg Transaction" value={formatCurrency(expenses.reduce((sum, s) => sum + s.amount, 0) / expenses.length)} loading={isLoading}/>
                <InfoCard label="Total Orders" value={expenses.filter((e) => e.type === "purchase").reduce((sum) => sum + 1, 0)} loading={isLoading}/>
            </div>

            <DataTable
                headers={["Date", "Type", "Receiver", "Amount", ""]}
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
                            <td className="px-4 py-3.5"><Skeleton className="styled-shape rounded-lg h-5 w-28" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="styled-shape rounded-lg h-5 w-20" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="styled-shape rounded-lg h-5 w-24" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="styled-shape rounded-lg h-5 w-24" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="styled-shape rounded-lg h-5 w-5" /></td>
                        </tr>
                    ))
                ) : (
                    paginatedItems.map((expense) => (
                        <tr key={expense.id} className="hover:bg-muted/20 transition-colors group">
                            <td className="px-4 py-3.5 text-xs text-muted-foreground whitespace-nowrap">{formatDate(expense.date)}</td>
                            <td className="px-4 py-3.5 text-xs text-muted-foreground whitespace-nowrap">{expense.type}</td>
                            <td className="px-4 py-3.5 text-sm font-semibold text-foreground">{expense.receiver || expense.supplierName || expense.employeeName}</td>
                            <td className="px-4 py-3.5 text-sm font-bold text-foreground">{formatCurrency(expense.amount)}</td>
                            <td className="px-4 py-3.5">
                                <div className="flex items-center gap-1 opacity:100 lg:opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Dialog open={editExpenseId === expense.id} onOpenChange={(open) => {
                                        setEditExpenseId(open ? expense.id : null)
                                        if (!open) setIsEditFormComplete(false)
                                    }}>
                                        <Can resource="expenses" action="edit">
                                            <DialogTrigger
                                                render={
                                                    <Button variant="ghost" size="icon-sm" title="Edit" className={cn("dark:hover:bg-foreground/10 cursor-pointer", expense.type === "purchase" && "hidden")}>
                                                        <Edit2 size={12} />
                                                    </Button>
                                                }
                                            />
                                        </Can>
                                        <DialogContent>
                                            {!isEditFormComplete && (
                                                <DialogHeader>
                                                    <div className="w-10 h-10 bg-[#214079]/15 styled-shape rounded-lg flex items-center justify-center">
                                                        <Receipt size={18} className="text-[#214079]" />
                                                    </div>
                                                    <div className="leading-2">
                                                        <DialogTitle>Edit {expense.type === "expense" ? "Expense" : "Salary"}</DialogTitle>
                                                        <DialogDescription>Update expense record details</DialogDescription>
                                                    </div>
                                                </DialogHeader>
                                            )}
                                            <ExpenseForm
                                                mode="edit"
                                                orgType="hardware"
                                                onCompleteChange={setIsEditFormComplete}
                                                onClose={() => {
                                                    setEditExpenseId(null)
                                                    setIsEditFormComplete(false)
                                                }}
                                                defaultValues={
                                                    {
                                                        id: expense.id,
                                                        type: expense.type as ExpenseType,
                                                        receiver: expense.receiver,
                                                        employeeId: expense.employeeId,
                                                        amount: expense.amount,
                                                        date: toDateInputValue(expense.date),
                                                        description: expense.description ? expense.description : "No description provided.",
                                                    }
                                                }
                                            />
                                        </DialogContent>
                                    </Dialog>
                                    {expense.description && (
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
                                                    <DialogTitle>Expense Description</DialogTitle>
                                                    <DialogDescription></DialogDescription>
                                                </DialogHeader>
                                                <Textarea
                                                    readOnly={true}
                                                    value={expense.description}
                                                    className="min-h-30 border-border"
                                                    aria-label="description"
                                                />
                                            </DialogContent>
                                        </Dialog>
                                    )}
                                    <AlertDialog
                                        open={deleteExpenseId === expense.id}
                                        onOpenChange={(open) => setDeleteExpenseId(open ? expense.id : undefined)}
                                    >
                                        <Can resource="expenses" action="delete">
                                            <AlertDialogTrigger
                                                render={
                                                    <Button
                                                        variant="destructive" size="icon-sm" title="Delete" className="dark:hover:bg-destructive/10 cursor-pointer">
                                                        <Trash2 size={12} />
                                                    </Button>
                                                }
                                            />
                                        </Can>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>Delete Expense?</AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    This permanently removes the expense and cannot be undone.
                                                </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel disabled={deletingExpense} className="cursor-pointer">Cancel</AlertDialogCancel>
                                                <Button
                                                    disabled={deletingExpense}
                                                    onClick={() => deleteExpenseMutation(expense.id)}
                                                    className="bg-destructive text-white hover:bg-destructive/90 cursor-pointer"
                                                >
                                                    {deletingExpense ? <Spinner className="h-4 w-4" /> : "Delete Expense"}
                                                </Button>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                </div>
                            </td>
                        </tr>
                    ))
                )}
            </DataTable>
            {(filtered.length === 0 && !isLoading) && (
                <div className="text-center py-20">
                    <div className="w-14 h-14 bg-muted rounded-2xl flex items-center justify-center mx-auto mb-4">
                        <Receipt size={22} className="text-muted-foreground" />
                    </div>
                    <p className="text-sm font-semibold text-foreground mb-1">No expenses found</p>
                    <p className="text-xs text-muted-foreground">Try adjusting your search or filters</p>
                </div>
            )}
        </div>
    );
}
export default ExpensesWrapper
