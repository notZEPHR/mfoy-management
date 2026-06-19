'use client'

import {useState} from 'react'
import {INVENTORY_FILTERS, INVENTORY_ITEMS} from "@/constants/utils";
import {Boxes, Edit2, Package, Plus, Trash2} from "lucide-react";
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
import ItemForm from "@/app/(root)/(hardware)/inventory/_components/item-form";
import InfoCard from "@/app/(root)/_components/info-card";
import SearchInput from "@/components/search-input";
import FilterPills from "@/components/filter-pills";
import {useOrg} from "@/lib/context/org-context";
import {InventorySkeleton} from "@/components/global-skeletons";
import {useNetwork} from "@/components/providers/network-provider";

const InventoryWrapper = () => {
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("all");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const {isOrgSwitching} = useOrg()
    const {isOnline} = useNetwork()

    const filtered = INVENTORY_ITEMS.filter(item => {
        const matchSearch = item.name.toLowerCase().includes(search.toLowerCase()) || item.sku.toLowerCase().includes(search.toLowerCase()) || item.category.toLowerCase().includes(search.toLowerCase());
        const matchFilter = filter === "all" || item.status === filter;
        return matchSearch && matchFilter;
    });

    const totalPages = Math.ceil(filtered.length / pageSize);
    const paginatedItems = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    if (isOrgSwitching) {
        return (
            <InventorySkeleton/>
        )
    }

    return (
        <div>
            <div className="flex flex-col md:flex-row gap-3 mb-5 items-stretch md:items-center">
                <SearchInput search={search} setSearch={setSearch} placeholder="Search inventory..." />
                <FilterPills filters={INVENTORY_FILTERS} active={filter} onClick={setFilter}/>
                <Dialog>
                    <DialogTrigger
                        render={
                            <Button disabled={!isOnline} className="flex items-center justify-center gap-2 px-4 py-2 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] rounded-lg text-sm font-bold transition-colors shadow-sm md:ml-auto cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm">
                                <Plus size={14} /> <span className="md:inline">Add Item</span>
                            </Button>
                        }
                    />
                    <DialogContent>
                        <DialogHeader className="flex flex-row gap-3 pt-3">
                            <div className="w-10 h-10 bg-[#214079]/15 rounded-lg flex items-center justify-center">
                                <Boxes size={18} className="text-[#214079]" />
                            </div>
                            <div className="leading-2">
                                <DialogTitle>Add Item</DialogTitle>
                                <DialogDescription>Add items to your inventory</DialogDescription>
                            </div>
                        </DialogHeader>
                        <ItemForm mode="add"/>
                    </DialogContent>
                </Dialog>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                <InfoCard label="Total SKUs" value={INVENTORY_ITEMS.length} color="text-foreground"/>
                <InfoCard label="Low Stock" value={INVENTORY_ITEMS.filter(i => i.status === "low-stock").length} color="text-amber-500"/>
                <InfoCard label="Out of Stock" value={INVENTORY_ITEMS.filter(i => i.status === "out-of-stock").length} color="text-red-500"/>
            </div>

            <DataTable
                headers={["Item / SKU", "Category", "Stock", "Buying Price/unit", "Selling Price/unit", "Supplier", "Status", ""]}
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
              <span className={cn("text-sm font-bold font-mono", item.units === 0 ? "text-red-500" : "text-foreground")}>
                {item.units}
              </span>
                        </td>
                        <td className="px-4 py-3.5 text-sm font-bold text-foreground font-mono">${item.buyingPrice}</td>
                        <td className="px-4 py-3.5 text-sm font-bold text-foreground font-mono">${item.sellingPrice}</td>
                        <td className="px-4 py-3.5 text-xs text-muted-foreground max-w-37.5 truncate">{item.supplier}</td>
                        <td className="px-4 py-3.5"><StockBadge status={item.status} /></td>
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
                                    <DialogContent>
                                        <DialogHeader>
                                            <DialogTitle>Add Supplier</DialogTitle>
                                            <DialogDescription>Add and manage suppliers</DialogDescription>
                                        </DialogHeader>
                                        <ItemForm
                                            mode="edit"
                                            defaultValues={
                                                {
                                                    id: item.id,
                                                    name: item.name,
                                                    category: item.category,
                                                    units: item.units,
                                                    buyingPrice: item.buyingPrice,
                                                    sellingPrice: item.sellingPrice,
                                                    supplier: item.supplier,
                                                }
                                            }
                                        />
                                    </DialogContent>
                                </Dialog>
                                <Button variant="destructive" size="icon-sm" title="Edit" className="cursor-pointer">
                                    <Trash2 size={12} />
                                </Button>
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
