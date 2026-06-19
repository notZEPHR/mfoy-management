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
import {Receipt, Eye, Plus, Upload, Edit2} from "lucide-react";
import ImportForm from "@/app/(root)/_components/import-form";
import {LODGE_EXPENSES_TRANSACTION} from "@/constants/utils";
import ExportButton from "@/components/export-button";
import InfoCard from "@/app/(root)/_components/info-card";
import {formatCurrency, getMonthName} from "@/lib/utils";
import Pagination from "@/app/(root)/_components/pagination";
import {useState} from "react";
import DataTable from "@/app/(root)/_components/data-table";
import ExpenseForm from "@/app/(root)/(hardware)/expenses/_components/expense-form";
import {Textarea} from "@/components/ui/textarea";
import {useOrg} from "@/lib/context/org-context";
import {ExpenditureSkeleton} from "@/components/global-skeletons";
import {useNetwork} from "@/components/providers/network-provider";

const ExpendituresWrapper = () => {
    const [search, setSearch] = useState("");
    const [months, setMonths] = useState<string[]>([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const {isOrgSwitching} = useOrg()
    const {isOnline} = useNetwork()

    const filtered = LODGE_EXPENSES_TRANSACTION.filter(item => {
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

    if (isOrgSwitching) {
        return (
            <ExpenditureSkeleton/>
        )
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
                                <Button disabled className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground styled-shape rounded-lg text-sm font-bold transition-colors cursor-pointer">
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
                            <ImportForm
                                headers={["Date", "Type", "Receiver", "Amount", "Description"]}
                                fileName="expenses_import_template"
                                sheetName="expenses"
                            />
                        </DialogContent>
                    </Dialog>
                    <ExportButton
                        headers={["Date", "Type", "Receiver", "Amount", "Description"]}
                        rows={LODGE_EXPENSES_TRANSACTION.map(s => [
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
                            <Button disabled={!isOnline} className="flex items-center justify-center gap-2 px-4 py-2 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] styled-shape rounded-lg text-sm font-bold transition-colors shadow-sm md:ml-auto cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm">
                                <Plus size={14} /> New Expense
                            </Button>
                        }
                    />
                    <DialogContent className="styled-shape rounded-lg">
                        <DialogHeader className="flex flex-row gap-3 pt-3">
                            <div className="w-10 h-10 bg-[#214079]/15 styled-shape rounded-lg flex items-center justify-center">
                                <Receipt size={18} className="text-[#214079]" />
                            </div>
                            <div className="leading-2">
                                <DialogTitle>Add Expense</DialogTitle>
                                <DialogDescription>Add and manage expenses</DialogDescription>
                            </div>
                        </DialogHeader>
                        <ExpenseForm mode="add"/>
                    </DialogContent>
                </Dialog>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                <InfoCard label="Total Expenses" value={formatCurrency(LODGE_EXPENSES_TRANSACTION.reduce((sum, s) => sum + s.amount, 0))}/>
                <InfoCard label="Transactions" value={LODGE_EXPENSES_TRANSACTION.length}/>
                <InfoCard label="Avg Transaction" value={formatCurrency(LODGE_EXPENSES_TRANSACTION.reduce((sum, s) => sum + s.amount, 0) / LODGE_EXPENSES_TRANSACTION.length)}/>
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
                {paginatedItems.map((purchase) => (
                    <tr key={purchase.id} className="hover:bg-muted/20 transition-colors group">
                        <td className="px-4 py-3.5 text-xs text-muted-foreground whitespace-nowrap">{purchase.date}</td>
                        <td className="px-4 py-3.5 text-xs text-muted-foreground whitespace-nowrap">{purchase.type}</td>
                        <td className="px-4 py-3.5 text-sm font-semibold text-foreground">{purchase.receiver}</td>
                        <td className="px-4 py-3.5 text-sm font-bold text-foreground">{formatCurrency(purchase.amount)}</td>
                        <td className="px-4 py-3.5">
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <Dialog>
                                    <DialogTrigger
                                        render={
                                            <Button variant="ghost" size="icon-sm" title="Edit" className="dark:hover:bg-foreground/10 cursor-pointer">
                                                <Edit2 size={12} />
                                            </Button>
                                        }
                                    />
                                    <DialogContent className="styled-shape rounded-lg">
                                        <DialogHeader>
                                            <DialogTitle>Edit Expense</DialogTitle>
                                            <DialogDescription>Update expense details</DialogDescription>
                                        </DialogHeader>
                                        <ExpenseForm
                                            mode="edit"
                                            defaultValues={
                                                {
                                                    type: purchase.type,
                                                    receiver: purchase.receiver,
                                                    amount: purchase.amount,
                                                    date: purchase.date,
                                                    description: purchase.description && purchase.description,
                                                }
                                            }
                                        />
                                    </DialogContent>
                                </Dialog>
                                {purchase.description && (
                                    <Dialog>
                                        <DialogTrigger
                                            render={
                                                <Button variant="ghost" size="icon-sm" title="View Description" className="dark:hover:bg-foreground/10 cursor-pointer">
                                                    <Eye size={12} />
                                                </Button>
                                            }
                                        />
                                        <DialogContent className="styled-shape styled-shape rounded-lg">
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
                        <Receipt size={22} className="text-muted-foreground" />
                    </div>
                    <p className="text-sm font-semibold text-foreground mb-1">No expenses found</p>
                    <p className="text-xs text-muted-foreground">Try adjusting your search or filters</p>
                </div>
            )}
        </div>
    );
}
export default ExpendituresWrapper
