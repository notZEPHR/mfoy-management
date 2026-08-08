"use client";

import {Can} from "@/lib/permissions/client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Trash2, Tag, Edit2, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import {
    Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
    AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
    AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useOrg } from "@/lib/context/org-context";
import { useNetwork } from "@/components/providers/network-provider";
import { listProductTypes } from "@/lib/actions/hardware/product-types/queries";
import { deleteProductType } from "@/lib/actions/hardware/product-types/mutations";
import ProductTypeForm from "./product-type-form";
import SearchInput from "@/components/search-input";
import InfoCard from "@/app/(root)/_components/info-card";
import Pagination from "@/app/(root)/_components/pagination";
import DataTable from "@/app/(root)/_components/data-table";

const InventoryTypesWrapper = () => {
    const { activeOrganization, isOrgLoading } = useOrg();
    const { isOnline } = useNetwork();
    const orgId = activeOrganization?.id;
    const queryClient = useQueryClient();

    const [search, setSearch] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [addOpen, setAddOpen] = useState(false);
    const [editId, setEditId] = useState<string | null>(null);
    const [deleteId, setDeleteId] = useState<string | null>(null);
    const [isFormComplete, setIsFormComplete] = useState<boolean>(false);
    const [isEditFormComplete, setIsEditFormComplete] = useState<boolean>(false);

    const { data: types = [], isLoading: loadingTypes } = useQuery({
        queryKey: ["product-types", orgId],
        queryFn: () => listProductTypes(),
        enabled: !!orgId,
        staleTime: 5 * 60 * 1000,
    });

    const isLoading = isOrgLoading || loadingTypes

    const filtered = types.filter(type => {
        return type.name.toLowerCase().includes(search.toLowerCase()) || type.category.toLowerCase().includes(search.toLowerCase());
    });

    const totalPages = Math.ceil(filtered.length / pageSize);
    const paginatedItems = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    const { mutate: remove, isPending: removing } = useMutation({
        mutationFn: (id: string) => deleteProductType(id),
        onMutate: () => {
            const toastId = toast.loading("Deleting type...");
            return { toastId };
        },
        onSuccess: (_data, _values, context) => {
            toast.dismiss(context?.toastId);
            setDeleteId(null);
            toast.success("Type deleted");
            queryClient.invalidateQueries({ queryKey: ["product-types", orgId] });
        },
        onError: (_error, _values, context) => {
            toast.dismiss(context?.toastId);
        },
    });

    return (
        <div>
            <div className="flex flex-col md:flex-row gap-3 mb-5 items-stretch md:items-center">
                <SearchInput search={search} setSearch={setSearch} placeholder="Search inventory types..." />
                <Dialog open={addOpen} onOpenChange={setAddOpen}>
                    <Can resource="inventoryTypes" action="create">
                        <DialogTrigger
                            render={
                                <Button disabled={!isOnline} className="flex items-center justify-center gap-2 px-4 py-2 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] styled-shape rounded-lg text-sm font-bold transition-colors shadow-sm md:ml-auto cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm">
                                    <Plus size={14} /> New type
                                </Button>
                            }
                        />
                    </Can>
                    <DialogContent className="styled-shape rounded-lg">
                        {!isFormComplete && (
                            <DialogHeader className="flex flex-row gap-3 pt-3">
                                <div className="w-10 h-10 bg-[#214079]/15 styled-shape rounded-lg flex items-center justify-center">
                                    <Tag size={18} className="text-[#214079]" />
                                </div>
                                <div className="leading-2">
                                    <DialogTitle>New inventory type</DialogTitle>
                                    <DialogDescription>Name it, pick a category, add its attributes</DialogDescription>
                                </div>
                            </DialogHeader>
                        )}
                        <ProductTypeForm
                            mode="add"
                            onCompleteChange={setIsFormComplete}
                            onClose={() => setAddOpen(false)}
                        />
                    </DialogContent>
                </Dialog>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                <InfoCard label="Total types" value={types.length} color="text-foreground" loading={isLoading}/>
            </div>

            <DataTable
                headers={["Product type", "Category", "Attributes", "Items", ""]}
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
                            <td className="px-4 py-3.5"><Skeleton className="h-5 w-28" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="h-5 w-20" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="h-5 w-40" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="h-5 w-10" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="h-5 w-5" /></td>
                        </tr>
                    ))
                ) : (
                    paginatedItems.map((type) => (
                        <tr key={type.id} className="hover:bg-muted/20 transition-colors group">
                            <td className="px-4 py-3.5">
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 bg-muted rounded-lg flex items-center justify-center shrink-0">
                                        <Tag size={13} className="text-muted-foreground" />
                                    </div>
                                    <p className="text-sm font-semibold text-foreground capitalize max-w-50 truncate">{type.name}</p>
                                </div>
                            </td>
                            <td className="px-4 py-3.5">
                                <Badge className="bg-[#214079]/10 text-[#214079] text-[11px] capitalize">{type.category}</Badge>
                            </td>
                            <td className="px-4 py-3.5">
                                <div className="flex flex-wrap gap-1.5 max-w-75">
                                    {type.attributes.length === 0 ? (
                                        <span className="text-xs text-muted-foreground">No attributes</span>
                                    ) : (
                                        type.attributes.map((a) => (
                                            <span key={a.key} className="inline-flex items-center gap-1 px-2 py-0.5 styled-shape rounded-lg bg-muted text-muted-foreground text-[11px] capitalize">
                                    {a.label}
                                                {a.kind === "select" && a.options?.length ? (
                                                    <span className="text-[10px] opacity-70">({a.options.length})</span>
                                                ) : null}
                                </span>
                                        ))
                                    )}
                                </div>
                            </td>
                            <td className="px-4 py-3.5 text-sm font-bold text-foreground font-mono">{type.itemCount ?? 0}</td>
                            <td className="px-4 py-3.5">
                                <div className="flex items-center gap-1 opacity:100 lg:opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Dialog open={editId === type.id} onOpenChange={(open) => {
                                        setEditId(open ? type.id : null)
                                        if (!open) {
                                            setIsEditFormComplete(false)
                                        }
                                    }}>
                                        <Can resource="inventoryTypes" action="edit">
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
                                                        <Tag size={18} className="text-[#214079]" />
                                                    </div>
                                                    <div className="leading-2">
                                                        <DialogTitle>Edit type</DialogTitle>
                                                        <DialogDescription>Update this type and its attributes</DialogDescription>
                                                    </div>
                                                </DialogHeader>
                                            )}
                                            <ProductTypeForm
                                                mode="edit"
                                                onCompleteChange={setIsEditFormComplete}
                                                onClose={() => {
                                                    setEditId(null)
                                                    setIsEditFormComplete(false)
                                                }}
                                                defaultValues={{
                                                    id: type.id,
                                                    name: type.name,
                                                    category: type.category,
                                                    attributes: type.attributes.map((a) => ({
                                                        label: a.label, kind: a.kind, options: a.options ?? [],
                                                    })),
                                                }}
                                            />
                                        </DialogContent>
                                    </Dialog>
                                    <AlertDialog open={deleteId === type.id} onOpenChange={(o) => setDeleteId(o ? type.id : null)}>
                                        <Can resource="inventoryTypes" action="delete">
                                            <AlertDialogTrigger
                                                render={
                                                    <Button onClick={() => setDeleteId(type.id)} variant="destructive" size="icon-sm" title="Delete" className="cursor-pointer">
                                                        <Trash2 size={12} />
                                                    </Button>
                                                }
                                            />
                                        </Can>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>Delete type</AlertDialogTitle>
                                                <AlertDialogDescription>This can&#39;t be undone. Types in use by inventory items can&#39;t be deleted.</AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel disabled={removing} className="cursor-pointer">Cancel</AlertDialogCancel>
                                                <Button
                                                    onClick={() => remove(type.id)}
                                                    disabled={!isOnline || removing}
                                                    className="bg-destructive text-white hover:bg-destructive/90 cursor-pointer"
                                                >
                                                    {removing ? <Spinner className="h-4 w-4" /> : "Delete type"}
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
                    <p className="text-sm font-semibold text-foreground mb-1">No product types found</p>
                    <p className="text-xs text-muted-foreground">Try adjusting your search or add new product types</p>
                </div>
            )}
        </div>
    );
};

export default InventoryTypesWrapper;
