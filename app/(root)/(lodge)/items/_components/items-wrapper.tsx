'use client'
import {Can} from "@/lib/permissions/client"

import SearchInput from "@/components/search-input";
import { useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger
} from "@/components/ui/dialog";
import {Button} from "@/components/ui/button";
import LodgeItemImportForm from "@/app/(root)/(lodge)/items/_components/lodge-item-import-form";
import ExportButton from "@/components/export-button";
import {Plus, Upload, ShoppingBasket, Package, Edit2, Boxes, RefreshCcw, PackagePlus, Trash2 } from "lucide-react";
import {useNetwork} from "@/components/providers/network-provider";
import InfoCard from "@/app/(root)/_components/info-card";
import {cn, getStockStatus} from "@/lib/utils";
import DataTable from "@/app/(root)/_components/data-table";
import Pagination from "@/app/(root)/_components/pagination";
import {Skeleton} from "@/components/ui/skeleton";
import {Spinner} from "@/components/ui/spinner";
import StockBadge from "@/components/stock-badge";
import {
    AlertDialog, AlertDialogCancel,
    AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger
} from "@/components/ui/alert-dialog";
import {INVENTORY_FILTERS} from "@/constants/utils";
import FilterPills from "@/components/filter-pills";
import {useOrg} from "@/lib/context/org-context";
import {listItems} from "@/lib/actions/lodge/items/queries";
import {deleteItem} from "@/lib/actions/lodge/items/mutations";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import LodgeItem from "@/app/(root)/(lodge)/items/_components/lodge-item-form";
import LodgeRestockForm from "@/app/(root)/(lodge)/items/_components/lodge-restock-form";

const ItemsWrapper = () => {
    const {isOnline} = useNetwork()
    const {activeOrganization, isOrgLoading} = useOrg()
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("all");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [addItem, setAddItem] = useState(false);
    const [importOpen, setImportOpen] = useState(false);
    const [isItemFormComplete, setIsItemFormComplete] = useState(false);
    const [editItemId, setEditItemId] = useState<string | null>(null);
    const [isEditFormComplete, setIsEditFormComplete] = useState(false);
    const [restockItemId, setRestockItemId] = useState<string | null>(null);
    const [isRestockFormComplete, setIsRestockFormComplete] = useState(false);
    const [deleteItemId, setDeleteItemId] = useState<string | null>(null);

    const orgId = activeOrganization?.id

    const { data: items = [], isLoading: loadingItems, isFetching } = useQuery({
        queryKey: ["items", orgId],
        queryFn: () => listItems(),
        enabled: !!orgId,
        staleTime: Infinity,
    })

    const isLoading = isOrgLoading || loadingItems || isFetching;

    const filtered = items.filter(item => {
        const matchSearch = item.name.toLowerCase().includes(search.toLowerCase());
        const matchFilter = filter === "all" || getStockStatus(item.units) === filter;
        return matchSearch && matchFilter;
    });

    const totalPages = Math.ceil(filtered.length / pageSize);
    const paginatedItems = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    const queryClient = useQueryClient()
    const {mutate: removeItemMutation, isPending: removingItem} = useMutation({
        mutationKey: ["remove-item", orgId],
        mutationFn: (id: string) => deleteItem(id),
        onMutate: () => {
            const toastId = toast.loading("Removing item...")
            return {toastId}
        },
        onSuccess: (_data, _values, context) => {
            setDeleteItemId(null)
            toast.dismiss(context?.toastId)
            toast.success("Item removed successfully")
            queryClient.invalidateQueries({ queryKey: ["items", orgId]})
            queryClient.invalidateQueries({ queryKey: ["activities", orgId]})
        },
        onError: (_error, _values, context) => {
            toast.dismiss(context?.toastId)
        }
    })

    return (
        <div>
            <div className="flex flex-col md:flex-row gap-3 mb-5 items-stretch md:items-center">
                <SearchInput search={search} setSearch={setSearch} placeholder="Search items..."/>
                <FilterPills filters={INVENTORY_FILTERS} active={filter} onClick={setFilter}/>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 no-scrollbar">
                    <Dialog open={importOpen} onOpenChange={setImportOpen}>
                        <DialogTrigger
                            render={
                                <Button className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground styled-shape rounded-lg text-sm font-bold transition-colors cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm">
                                    <Upload size={14} /> Import
                                </Button>
                            }
                        />
                        <DialogContent className="styled-shape styled-shape rounded-lg">
                            <DialogHeader className="flex flex-row gap-3 pt-3">
                                <div className="w-10 h-10 bg-[#214079]/15 styled-shape rounded-lg flex items-center justify-center">
                                    <Upload size={18} className="text-[#214079]" />
                                </div>
                                <div className="leading-2">
                                    <DialogTitle>Import Items</DialogTitle>
                                    <DialogDescription>Add more than one items at once</DialogDescription>
                                </div>
                            </DialogHeader>
                            <LodgeItemImportForm onImported={() => setImportOpen(false)} />
                        </DialogContent>
                    </Dialog>

                    <ExportButton
                        headers={["Item", "Stock", "Status"]}
                        rows={items.map((s) => [
                            s.name,
                            s.units,
                            getStockStatus(s.units),
                        ])}
                        filename="all_bookings"
                        sheetName="bookings"
                    />
                </div>
                <Dialog open={addItem} onOpenChange={(open) => {
                    setAddItem(open)
                    if (!open) setIsItemFormComplete(false)
                }}>
                    <Can resource="items" action="create">
                        <DialogTrigger
                            render={
                                <Button disabled={!isOnline} className="flex items-center justify-center gap-2 px-4 py-2 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] styled-shape rounded-lg text-sm font-bold transition-colors shadow-md md:ml-auto cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm">
                                    <Plus size={14} /> <span className="md:inline">New Item</span>
                                </Button>
                            }
                        />
                    </Can>
                    <DialogContent className="styled-shape styled-shape rounded-lg">
                        {!isItemFormComplete && (
                            <DialogHeader className="flex flex-row gap-3 pt-3">
                                <div className="w-10 h-10 bg-[#214079]/15 styled-shape rounded-lg flex items-center justify-center">
                                    <ShoppingBasket size={18} className="text-[#214079]" />
                                </div>
                                <div className="leading-2">
                                    <DialogTitle>New Item</DialogTitle>
                                    <DialogDescription>Add and manage items in your organization</DialogDescription>
                                </div>
                            </DialogHeader>
                        )}
                        <LodgeItem
                            mode="add"
                            onCompleteChange={setIsItemFormComplete}
                        />
                    </DialogContent>
                </Dialog>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                <InfoCard label="Total Items" value={items.length} loading={isLoading}/>
                <InfoCard label="Low Stock" value={items.filter(i => getStockStatus(i.units) === "low-stock").length} color="text-amber-500" loading={isLoading}/>
                <InfoCard label="Out of Stock" value={items.filter(i => getStockStatus(i.units) === "out-of-stock").length} color="text-red-500" loading={isLoading}/>
            </div>

            <DataTable
                headers={["Item", "Stock", "Status", ""]}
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
                {(isLoading && items.length === 0) ? (
                    Array.from({ length: pageSize }).map((_, index) => (
                        <tr key={index}>
                            <td className="px-4 py-3.5"><Skeleton className="h-5 w-28" /></td>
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
                                    <p className="text-sm font-semibold text-foreground max-w-50 truncate">{item.name}</p>
                                </div>
                            </td>
                            <td className="px-4 py-3.5">
                              <span className={cn("text-sm font-bold font-mono", item.units === 0 ? "text-red-500" : "text-foreground")}>
                                {item.units}
                              </span>
                            </td>
                            <td className="px-4 py-3.5"><StockBadge status={getStockStatus(item.units)} /></td>
                            <td className="px-4 py-3.5">
                                <div className="flex items-center gap-1 opacity:100 lg:opacity-0group-hover:opacity-100 transition-opacity">
                                    <Dialog open={editItemId === item.id} onOpenChange={(open) => {
                                        setEditItemId(open ? item.id : null)
                                        if (!open) {
                                            setIsEditFormComplete(false)
                                        }
                                    }}>
                                        <Can resource="items" action="edit">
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
                                                        <DialogDescription>Edit room item details</DialogDescription>
                                                    </div>
                                                </DialogHeader>
                                            )}
                                            <LodgeItem
                                                mode="edit"
                                                defaultValues={{
                                                    id: item.id,
                                                    name: item.name,
                                                    units: item.units,
                                                    reorderThreshold: item.reorderThreshold,
                                                    replaceEveryDays: item.replaceEveryDays,
                                                    lastReplacedAt: item.lastReplacedAt ? new Date(item.lastReplacedAt).toISOString() : null,
                                                    perCheckInUnits: item.perCheckInUnits,
                                                }}
                                                onCompleteChange={setIsEditFormComplete}
                                                onClose={() => setEditItemId(null)}
                                            />
                                        </DialogContent>
                                    </Dialog>
                                    <Dialog open={restockItemId === item.id} onOpenChange={(open) => {
                                        setRestockItemId(open ? item.id : null)
                                        if (!open) {
                                            setIsRestockFormComplete(false)
                                        }
                                    }}>
                                        <Can resource="items" action="edit">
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
                                                        <DialogDescription>Restock room items</DialogDescription>
                                                    </div>
                                                </DialogHeader>
                                            )}
                                            <LodgeRestockForm
                                                item={item}
                                                onCompleteChange={setIsRestockFormComplete}
                                                onClose={() => setRestockItemId(null)}
                                            />
                                        </DialogContent>
                                    </Dialog>
                                    <AlertDialog open={deleteItemId === item.id} onOpenChange={(isOpen) => {
                                        if (!isOpen) setDeleteItemId(null)
                                    }}>
                                        <Can resource="items" action="delete">
                                            <AlertDialogTrigger
                                                render={
                                                    <Button onClick={() => setDeleteItemId(item.id)} variant="destructive" size="icon-sm" title="Delete" className="cursor-pointer">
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
                                                    disabled={removingItem}
                                                    className="cursor-pointer"
                                                >
                                                    Cancel
                                                </AlertDialogCancel>
                                                <Button
                                                    onClick={() => removeItemMutation(item.id)}
                                                    disabled={!isOnline || removingItem}
                                                    className="bg-destructive text-white hover:bg-destructive/90 cursor-pointer"
                                                >
                                                    {removingItem ? <Spinner className="h-4 w-4"/> : "Delete"}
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
    )
}
export default ItemsWrapper
