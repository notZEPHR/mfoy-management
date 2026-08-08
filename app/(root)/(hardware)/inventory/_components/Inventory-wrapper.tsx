'use client'
import {Can} from "@/lib/permissions/client"

import {useState} from 'react'
import {INVENTORY_FILTERS} from "@/constants/utils";
import {Boxes, Edit2, Package, PackagePlus, Plus, RefreshCcw, Trash2, Upload} from "lucide-react";
import {Button} from "@/components/ui/button";
import {cn, formatCurrency, getStockStatus} from "@/lib/utils";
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
import InventoryItemForm from "@/app/(root)/(hardware)/inventory/_components/inventory-item-form";
import InfoCard from "@/app/(root)/_components/info-card";
import SearchInput from "@/components/search-input";
import FilterPills from "@/components/filter-pills";
import {useOrg} from "@/lib/context/org-context";
import {InventorySkeleton} from "@/components/global-skeletons";
import {useNetwork} from "@/components/providers/network-provider";
import InventoryImportForm from "@/app/(root)/(hardware)/inventory/_components/inventory-import-form";
import {listInventory} from "@/lib/actions/hardware/inventory/queries";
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
import {removeInventory} from "@/lib/actions/hardware/inventory/mutations";
import { toast } from "sonner";
import RestockForm from "@/app/(root)/(hardware)/inventory/_components/restock-form";

const InventoryWrapper = () => {
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("all");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [isFormComplete, setIsFormComplete] = useState<boolean>(false);
    const [isEditFormComplete, setIsEditFormComplete] = useState<boolean>(false);
    const [open, setOpen] = useState(false);
    const [importOpen, setImportOpen] = useState(false);
    const [editInventoryId, setEditInventoryId] = useState<string | null>(null);
    const [deleteInventoryItemId, setDeleteInventoryItemId] = useState<string | null>(null);
    const [isRestockFormComplete, setIsRestockFormComplete] = useState<boolean>(false);
    const [restockInventoryId, setRestockInventoryId] = useState<string | null>(null);
    const {isOrgSwitching, isOrgLoading, activeOrganization} = useOrg()
    const {isOnline} = useNetwork()

    const orgId = activeOrganization?.id
    const {data: inventoryItems = [], isLoading: loadingInventoryItems, isFetching} = useQuery({
        queryKey: ["inventory", orgId],
        queryFn: () => listInventory(),
        enabled: !!orgId,
        staleTime: 7 * 60 * 60 * 1000,
    })

    const isLoading = isOrgLoading || loadingInventoryItems || isFetching;

    const filtered = inventoryItems.filter(item => {
        const matchSearch = item.name.toLowerCase().includes(search.toLowerCase()) || item.sku.toLowerCase().includes(search.toLowerCase()) || item.category.toLowerCase().includes(search.toLowerCase());
        const matchFilter = filter === "all" || getStockStatus(item.units) === filter;
        return matchSearch && matchFilter;
    });

    const totalPages = Math.ceil(filtered.length / pageSize);
    const paginatedItems = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    const queryClient = useQueryClient()
    const {mutate: removeInventoryMutation, isPending: removingInventory} = useMutation({
        mutationKey: ["remove-inventory", orgId],
        mutationFn: (id: string) => removeInventory(id),
        onMutate: () => {
            const toastId = toast.loading("Removing inventory item...")
            return {toastId}
        },
        onSuccess: (_data, _values, context) => {
            setDeleteInventoryItemId(null)
            toast.dismiss(context?.toastId)
            toast.success("Inventory item removed successfully")
            queryClient.invalidateQueries({ queryKey: ["inventory", orgId]})
            queryClient.invalidateQueries({ queryKey: ['activities', orgId]})
        },
        onError: (_error, _values, context) => {
            toast.dismiss(context?.toastId)
        }
    })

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
                <Dialog open={importOpen} onOpenChange={setImportOpen}>
                    <DialogTrigger
                        render={
                            <Button className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground styled-shape rounded-lg text-sm font-bold transition-colors cursor-pointer">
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
                                <DialogTitle>Import Inventory</DialogTitle>
                                <DialogDescription>Add more than one inventory items at once</DialogDescription>
                            </div>
                        </DialogHeader>
                        <InventoryImportForm onImported={() => setImportOpen(false)} />
                    </DialogContent>
                </Dialog>
                <Dialog open={open} onOpenChange={(open) => {
                    setOpen(open)
                    if (!open) {
                        setIsFormComplete(false)
                    }
                }}>
                    <Can resource="inventory" action="create">
                        <DialogTrigger
                            render={
                                <Button disabled={!isOnline} className="flex items-center justify-center gap-2 px-4 py-2 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] styled-shape rounded-lg text-sm font-bold transition-colors shadow-sm md:ml-auto cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm">
                                    <Plus size={14} /> <span className="md:inline">Add Item</span>
                                </Button>
                            }
                        />
                    </Can>
                    <DialogContent className="styled-shape rounded-lg">
                        {!isFormComplete && (
                            <DialogHeader className="flex flex-row gap-3 pt-3">
                                <div className="w-10 h-10 bg-[#214079]/15 styled-shape rounded-lg flex items-center justify-center">
                                    <Boxes size={18} className="text-[#214079]" />
                                </div>
                                <div className="leading-2">
                                    <DialogTitle>Add Item</DialogTitle>
                                    <DialogDescription>Add items to your inventory</DialogDescription>
                                </div>
                            </DialogHeader>
                        )}
                        <InventoryItemForm
                            mode="add"
                            onCompleteChange={setIsFormComplete}
                        />
                    </DialogContent>
                </Dialog>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                <InfoCard label="Total SKUs" value={inventoryItems.length} color="text-foreground" loading={isLoading}/>
                <InfoCard label="Low Stock" value={inventoryItems.filter(i => getStockStatus(i.units) === "low-stock").length} color="text-amber-500" loading={isLoading}/>
                <InfoCard label="Out of Stock" value={inventoryItems.filter(i => getStockStatus(i.units) === "out-of-stock").length} color="text-red-500" loading={isLoading}/>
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
                {(isLoading && inventoryItems.length === 0) ? (
                    Array.from({ length: pageSize }).map((_, index) => (
                        <tr key={index}>
                            <td className="px-4 py-3.5"><Skeleton className="h-5 w-28" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="h-5 w-20" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="h-5 w-24" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="h-5 w-24" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="h-5 w-24" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="h-5 w-20" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="h-6 w-16 rounded-full" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="h-5 w-5" /></td>
                        </tr>
                    ))
                ) : (
                    paginatedItems.map((item) => (
                        <tr key={item.id} className="hover:bg-muted/20 transition-colors group">
                            <td className="px-4 py-3.5">
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 bg-muted rounded-lg flex items-center justify-center shrink-0">
                                        <Package size={13} className="text-muted-foreground" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-semibold text-foreground max-w-50 truncate">{item.name}</p>
                                        <p className="text-[10px] text-muted-foreground font-mono truncate">{item.sku}</p>
                                    </div>
                                </div>
                            </td>
                            <td className="px-4 py-3.5 text-xs text-muted-foreground capitalize">{item.category}</td>
                            <td className="px-4 py-3.5">
                              <span className={cn("text-sm font-bold font-mono", item.units === 0 ? "text-red-500" : "text-foreground")}>
                                {item.units}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-sm font-bold text-foreground font-mono">{formatCurrency(item.buyingPrice)}</td>
                            <td className="px-4 py-3.5 text-sm font-bold text-foreground font-mono">{formatCurrency(item.sellingPrice)}</td>
                            <td className="px-4 py-3.5 text-xs text-muted-foreground max-w-37.5 truncate">{item.supplierName}</td>
                            <td className="px-4 py-3.5"><StockBadge status={getStockStatus(item.units)} /></td>
                            <td className="px-4 py-3.5">
                                <div className="flex items-center gap-1 opacity:100 lg:opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Dialog open={editInventoryId === item.id} onOpenChange={(open) => {
                                        setEditInventoryId(open ? item.id : null)
                                        if (!open) {
                                            setIsEditFormComplete(false)
                                        }
                                    }}>
                                        <Can resource="inventory" action="edit">
                                            <DialogTrigger
                                                render={
                                                    <Button variant="ghost" size="icon-sm" title="Edit" className="dark:hover:bg-foreground/10 cursor-pointer">
                                                        <Edit2 size={12} />
                                                    </Button>
                                                }
                                            />
                                        </Can>
                                        <DialogContent>
                                            {!isEditFormComplete && (
                                                <DialogHeader className="flex flex-row gap-3 pt-3">
                                                    <div className="w-10 h-10 bg-[#214079]/15 styled-shape rounded-lg flex items-center justify-center">
                                                        <Boxes size={18} className="text-[#214079]" />
                                                    </div>
                                                    <div className="leading-2">
                                                        <DialogTitle>Edit item</DialogTitle>
                                                        <DialogDescription>Edit inventory item details</DialogDescription>
                                                    </div>
                                                </DialogHeader>
                                            )}
                                            <InventoryItemForm
                                                mode="edit"
                                                onCompleteChange={setIsEditFormComplete}
                                                onClose={() => {
                                                    setEditInventoryId(null)
                                                    setIsEditFormComplete(false)
                                                }}
                                                defaultValues={
                                                    {
                                                        id: item.id,
                                                        name: item.name,
                                                        sku: item.sku,
                                                        category: item.category,
                                                        typeId: item.typeId ?? "",
                                                        attributes: item.attributes ?? {},
                                                        units: item.units,
                                                        measurement: item.measurement,
                                                        buyingPrice: item.buyingPrice,
                                                        sellingPrice: item.sellingPrice,
                                                        supplierId: item.supplierId ?? "",
                                                    }
                                                }
                                            />
                                        </DialogContent>
                                    </Dialog>
                                    <Dialog open={restockInventoryId === item.id} onOpenChange={(open) => {
                                        setRestockInventoryId(open ? item.id : null)
                                        if (!open) {
                                            setIsRestockFormComplete(false)
                                        }
                                    }}>
                                        <Can resource="inventory" action="edit">
                                            <DialogTrigger
                                                render={
                                                    <Button variant="ghost" size="icon-sm" title="Restock" className="dark:hover:bg-foreground/10 cursor-pointer">
                                                        <RefreshCcw size={12} />
                                                    </Button>
                                                }
                                            />
                                        </Can>
                                        <DialogContent>
                                            {!isRestockFormComplete && (
                                                <DialogHeader className="flex flex-row gap-3 pt-3">
                                                    <div className="w-10 h-10 bg-[#214079]/15 styled-shape rounded-lg flex items-center justify-center">
                                                        <PackagePlus size={18} className="text-[#214079]" />
                                                    </div>
                                                    <div className="leading-2">
                                                        <DialogTitle>Restock item</DialogTitle>
                                                        <DialogDescription>Restock inventory items</DialogDescription>
                                                    </div>
                                                </DialogHeader>
                                            )}
                                            <RestockForm
                                                item={item}
                                                onCompleteChange={setIsRestockFormComplete}
                                                onClose={() => setRestockInventoryId(null)}
                                            />
                                        </DialogContent>
                                    </Dialog>
                                    <AlertDialog open={deleteInventoryItemId === item.id} onOpenChange={(isOpen) => {
                                        if (!isOpen) setDeleteInventoryItemId(null)
                                    }}>
                                        <Can resource="inventory" action="delete">
                                            <AlertDialogTrigger
                                                render={
                                                    <Button onClick={() => setDeleteInventoryItemId(item.id)} variant="destructive" size="icon-sm" title="Delete" className="cursor-pointer">
                                                        <Trash2 size={12} />
                                                    </Button>
                                                }
                                            />
                                        </Can>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>Delete Item</AlertDialogTitle>
                                                <AlertDialogDescription>Are you sure you want to delete this item? This action cannot be undone</AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel
                                                    disabled={removingInventory}
                                                    className="cursor-pointer"
                                                >
                                                    Cancel
                                                </AlertDialogCancel>
                                                <Button
                                                    onClick={() => removeInventoryMutation(item.id)}
                                                    disabled={!isOnline || removingInventory}
                                                    className="bg-destructive text-white hover:bg-destructive/90 cursor-pointer"
                                                >
                                                    {removingInventory ? <Spinner className="h-4 w-4"/> : "Delete"}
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
