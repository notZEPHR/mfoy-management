'use client'

import {useState} from 'react'
import {INVENTORY_ITEMS} from "@/constants/utils";
import {Edit2, Package, Plus, Trash2} from "lucide-react";
import {Button} from "@/components/ui/button";
import {cn} from "@/lib/utils";
import DataTable from "@/app/(root)/_components/data-table";
import StockBadge from "@/components/stock-badge";
import Pagination from "@/app/(root)/_components/pagination";
import {
    DialogContent,
    DialogHeader,
    Dialog,
    DialogTrigger,
    DialogDescription, DialogTitle
} from "@/components/ui/dialog";
import AddItemForm from "@/app/(root)/(hardware)/inventory/_components/add-item-form";
import InfoCard from "@/app/(root)/_components/info-card";
import SearchInput from "@/components/search-input";

const InventoryWrapper = () => {
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("all");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const filtered = INVENTORY_ITEMS.filter(item => {
        const matchSearch = item.name.toLowerCase().includes(search.toLowerCase()) || item.sku.toLowerCase().includes(search.toLowerCase()) || item.category.toLowerCase().includes(search.toLowerCase());
        const matchFilter = filter === "all" || item.status === filter;
        return matchSearch && matchFilter;
    });

    const totalPages = Math.ceil(filtered.length / pageSize);
    const paginatedItems = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    return (
        <div>
            <div className="flex flex-col md:flex-row gap-3 mb-5 items-stretch md:items-center">
                <SearchInput search={search} setSearch={setSearch} placeholder="Search inventory..." />
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 no-scrollbar">
                    {["all", "in-stock", "low-stock", "out-of-stock"].map((f) => (
                        <Button
                            key={f}
                            onClick={() => setFilter(f)}
                            className={cn(
                                "px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors capitalize cursor-pointer whitespace-nowrap",
                                filter === f ? "bg-[#C4A84C] text-[#1A1815] shadow-sm hover:bg-[#C4A84C]" : "bg-muted text-muted-foreground hover:text-foreground hover:bg-muted"
                            )}
                        >
                            {f === "all" ? "All" : f.replace(/-/g, " ")}
                        </Button>
                    ))}
                </div>
                <Dialog>
                    <DialogTrigger
                        render={
                            <Button className="flex items-center justify-center gap-2 px-4 py-2 bg-[#C4A84C] hover:bg-[#B89840] text-[#1A1815] rounded-xl text-sm font-bold transition-colors shadow-sm md:ml-auto cursor-pointer">
                                <Plus size={14} /> <span className="md:inline">Add Item</span>
                            </Button>
                        }
                    />
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Add Item</DialogTitle>
                            <DialogDescription>Add items to your inventory</DialogDescription>
                        </DialogHeader>
                        <AddItemForm />
                    </DialogContent>
                </Dialog>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                <InfoCard label="Total SKUs" value={INVENTORY_ITEMS.length} color="text-foreground"/>
                <InfoCard label="Low Stock" value={INVENTORY_ITEMS.filter(i => i.status === "low-stock").length} color="text-amber-500"/>
                <InfoCard label="Out of Stock" value={INVENTORY_ITEMS.filter(i => i.status === "out-of-stock").length} color="text-red-500"/>
            </div>

            <DataTable
                headers={["Item / SKU", "Category", "Stock", "Reorder at", "Unit Price", "Supplier", "Status", ""]}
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
                {paginatedItems.map((item) => (
                    <tr key={item.id} className="hover:bg-muted/20 transition-colors group">
                        <td className="px-4 py-3.5">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 bg-muted rounded-lg flex items-center justify-center shrink-0">
                                    <Package size={13} className="text-muted-foreground" />
                                </div>
                                <div>
                                    <p className="text-sm font-semibold text-foreground max-w-50 truncate">{item.name}</p>
                                    <p className="text-[10px] text-muted-foreground font-mono">{item.sku}</p>
                                </div>
                            </div>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-muted-foreground">{item.category}</td>
                        <td className="px-4 py-3.5">
              <span className={cn("text-sm font-bold font-mono", item.stock === 0 ? "text-red-500" : "text-foreground")}>
                {item.stock}
              </span>
                        </td>
                        <td className="px-4 py-3.5 text-sm font-bold text-foreground font-mono">${item.price.toFixed(2)}</td>
                        <td className="px-4 py-3.5 text-xs text-muted-foreground max-w-37.5 truncate">{item.supplier}</td>
                        <td className="px-4 py-3.5"><StockBadge status={item.status} /></td>
                        <td className="px-4 py-3.5">
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <Button className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"><Edit2 size={12} /></Button>
                                <Button className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-red-500 transition-colors"><Trash2 size={12} /></Button>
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
                    <p className="text-xs text-muted-foreground">Try adjusting your search or filter</p>
                </div>
            )}
        </div>
    );
}
export default InventoryWrapper
