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
import {Eye, Package, Plus, Upload} from "lucide-react";
import ImportForm from "@/app/(root)/_components/import-form";
import {EXPENSES_TRANSACTION} from "@/constants/utils";
import ExportButton from "@/components/export-button";
import InfoCard from "@/app/(root)/_components/info-card";
import {formatCurrency, getMonthName} from "@/lib/utils";
import Pagination from "@/app/(root)/_components/pagination";
import {useState} from "react";
import DataTable from "@/app/(root)/_components/data-table";
import ExpenseForm from "@/app/(root)/(hardware)/expenses/_components/expense-form";
import {Textarea} from "@/components/ui/textarea";

const ExpensesWrapper = () => {
    const [search, setSearch] = useState("");
    const [months, setMonths] = useState<string[]>([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const filtered = EXPENSES_TRANSACTION.filter(item => {
        const matchSearch =
            item.receiver.toLowerCase().includes(search.toLowerCase()) ||
            item.type.toLowerCase().includes(search.toLowerCase())
        const matchMonth = months.length === 0 || months.includes(getMonthName(new Date(item.date).getMonth()))
        return matchSearch && matchMonth;
    });

    const totalPages = Math.ceil(filtered.length / pageSize);
    const paginatedItems = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    const handleMonthChange = (value: string[]) => {
        setMonths(value)
        setCurrentPage(1)
    }
    return (
        <div>
            <div className="flex flex-col md:flex-row gap-3 mb-5 items-stretch md:items-center">
                <SearchInput search={search} setSearch={setSearch} placeholder="Search expenses..." />
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 no-scrollbar">
                    <FilterButton value={months} onChange={handleMonthChange}/>
                    <Dialog>
                        <DialogTrigger
                            render={
                                <Button className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground rounded-xl text-sm font-bold transition-colors cursor-pointer">
                                    <Upload size={14} /> Import
                                </Button>
                            }
                        />
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Import Expenses</DialogTitle>
                                <DialogDescription>Add more than one expense at once</DialogDescription>
                            </DialogHeader>
                            <ImportForm
                                headers={["Date", "Type", "Receiver", "Amount", "Description"]}
                                fileName="expenses_import_template"
                                sheetName="expenses"
                            />
                        </DialogContent>
                    </Dialog>
                    <ExportButton
                        headers={["Ref", "Date", "Type", "Receiver", "Amount", "Description"]}
                        rows={EXPENSES_TRANSACTION.map(s => [
                            s.ref,
                            s.date,
                            s.type,
                            s.receiver,
                            s.amount,
                            s.description,
                        ])}
                        filename="all_expenses"
                        sheetName="expenses"
                    />
                </div>
                <Dialog>
                    <DialogTrigger
                        render={
                            <Button className="flex items-center justify-center gap-2 px-4 py-2 bg-[#C4A84C] hover:bg-[#B89840] text-[#1A1815] rounded-xl text-sm font-bold transition-colors shadow-sm md:ml-auto cursor-pointer">
                                <Plus size={14} /> New Expense
                            </Button>
                        }
                    />
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Add Expense</DialogTitle>
                            <DialogDescription>Add and manage expenses</DialogDescription>
                        </DialogHeader>
                        <ExpenseForm mode="add"/>
                    </DialogContent>
                </Dialog>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-5">
                <InfoCard label="Total Expenses" value={formatCurrency(EXPENSES_TRANSACTION.reduce((sum, s) => sum + s.amount, 0))}/>
                <InfoCard label="Transactions" value={EXPENSES_TRANSACTION.length}/>
                <InfoCard label="Avg Transaction" value={formatCurrency(EXPENSES_TRANSACTION.reduce((sum, s) => sum + s.amount, 0) / EXPENSES_TRANSACTION.length)}/>
                <InfoCard label="Total Orders" value={EXPENSES_TRANSACTION.filter((e) => e.type === "purchase").reduce((sum) => sum + 1, 0)}/>
            </div>

            <DataTable
                headers={["Ref", "Date", "Type", "Receiver", "Amount", ""]}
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
                {paginatedItems.map((purchase) => (
                    <tr key={purchase.id} className="hover:bg-muted/20 transition-colors group">
                        <td className="px-4 py-3.5 font-mono text-xs font-semibold text-foreground">{purchase.ref}</td>
                        <td className="px-4 py-3.5 text-xs text-muted-foreground whitespace-nowrap">{purchase.date}</td>
                        <td className="px-4 py-3.5 text-xs text-muted-foreground whitespace-nowrap">{purchase.type}</td>
                        <td className="px-4 py-3.5 text-sm font-semibold text-foreground">{purchase.receiver}</td>
                        <td className="px-4 py-3.5 text-sm font-bold text-foreground">{formatCurrency(purchase.amount)}</td>
                        <td className="px-4 py-3.5">
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                {purchase.description && (
                                    <Dialog>
                                        <DialogTrigger
                                            render={
                                                <Button variant="ghost" size="icon-sm" title="View Description" className="cursor-pointer">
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
                                                value={purchase.description}
                                                className="min-h-30 border-border"
                                                aria-label="description"
                                                disabled
                                            />
                                        </DialogContent>
                                    </Dialog>
                                )}
                            </div>
                        </td>
                    </tr>
                ))}
            </DataTable>
            {filtered.length === 0 && (
                <div className="text-center py-20">
                    <div className="w-14 h-14 bg-muted rounded-2xl flex items-center justify-center mx-auto mb-4">
                        <Package size={22} className="text-muted-foreground" />
                    </div>
                    <p className="text-sm font-semibold text-foreground mb-1">No items found</p>
                    <p className="text-xs text-muted-foreground">Try adjusting your search or filters</p>
                </div>
            )}
        </div>
    );
}
export default ExpensesWrapper
