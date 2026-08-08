'use client'
import {Can} from "@/lib/permissions/client"

import DataTable from "@/app/(root)/_components/data-table";
import {formatCurrency, formatMonthYear} from "@/lib/utils";
import {Edit2, Mail, MapPin, Plus, Trash2, Truck, Upload} from "lucide-react";
import {useState} from 'react'
import {Badge} from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import InfoCard from "@/app/(root)/_components/info-card";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger
} from "@/components/ui/dialog";
import SupplierImportForm from "@/app/(root)/(hardware)/suppliers/_components/supplier-import-form";
import Pagination from "@/app/(root)/_components/pagination";
import {Countries, SupplierStatus} from "@/types/utils";
import {
    AlertDialog, AlertDialogCancel,
    AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger
} from "@/components/ui/alert-dialog";
import ExportButton from "@/components/export-button";
import SupplierForm from "@/app/(root)/(hardware)/suppliers/_components/supplier-form";
import SearchInput from "@/components/search-input";
import {useOrg} from "@/lib/context/org-context";
import {SupplierSkeleton} from "@/components/global-skeletons";
import {useNetwork} from "@/components/providers/network-provider";
import {listSuppliers} from "@/lib/actions/hardware/suppliers/queries";
import {useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {Skeleton} from "@/components/ui/skeleton";
import {removeSupplier} from "@/lib/actions/hardware/suppliers/mutations";
import { toast } from "sonner";
import { Spinner } from "@/components/ui/spinner";

const SuppliersWrapper = () => {
    const {isOnline} = useNetwork()
    const {isOrgSwitching, activeOrganization, isOrgLoading} = useOrg()
    const [search, setSearch] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [isFormComplete, setIsFormComplete] = useState<boolean>(false);
    const [isEditFormComplete, setIsEditFormComplete] = useState<boolean>(false);
    const [editSupplierId, setEditSupplierId] = useState<string | null>(null);
    const [deleteSupplierId, setDeleteSupplierId] = useState<string | null>(null);
    const [open, setOpen] = useState(false);
    const [importOpen, setImportOpen] = useState(false);

    const orgId = activeOrganization?.id;
    const {data: suppliers = [], isLoading: loadingSuppliers, isFetching} = useQuery({
        queryKey: ['suppliers', orgId],
        queryFn: () => listSuppliers(),
        enabled: !!orgId,
        staleTime: 7 * 24 * 60 * 60 * 1000,
    })

    const isLoading = isOrgLoading || loadingSuppliers || isFetching;

    const queryClient = useQueryClient()
    const {mutate: removeSupplierMutation, isPending: removingSupplier} = useMutation({
        mutationKey: ['remove-supplier', orgId],
        mutationFn: (supplierId: string) => removeSupplier(supplierId),
        onMutate: () => {
            const toastId = toast.loading('Removing supplier...')
            return {toastId}
        },
        onSuccess: (_data, _values, context) => {
            toast.dismiss(context?.toastId)
            toast.success('Supplier removed successfully')
            setDeleteSupplierId(null)
            queryClient.invalidateQueries({ queryKey: ['suppliers', orgId]})
            queryClient.invalidateQueries({ queryKey: ['activities', orgId]})
        },
        onError: (_error, _values, context) => {
            toast.dismiss(context?.toastId)
        },
    })

    const filtered = suppliers.filter(s =>
        s.name.toLowerCase().includes(search.toLowerCase()) ||
        s.contact?.toLowerCase().includes(search.toLowerCase())
    );

    const totalPages = Math.ceil(filtered.length / pageSize);
    const paginatedItems = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    if (isOrgSwitching) {
        return (
            <SupplierSkeleton/>
        )
    }

    return (
        <div>
            <div className="flex flex-col md:flex-row gap-3 mb-5 items-stretch md:items-center">
                <SearchInput search={search} setSearch={setSearch} placeholder="Search suppliers..." />
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 no-scrollbar">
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
                                <div className="w-10 h-10 bg-[#214079]/15 styled-shape rounded-lg flex items-center justify-center transition-all active:scale-95 active:translate-y-0.5 active:shadow-sm">
                                    <Upload size={18} className="text-[#214079]" />
                                </div>
                                <div className="leading-2">
                                    <DialogTitle>Import Suppliers</DialogTitle>
                                    <DialogDescription>Add more than one suppliers at once</DialogDescription>
                                </div>
                            </DialogHeader>
                            <SupplierImportForm onImported={() => setImportOpen(false)} />
                        </DialogContent>
                    </Dialog>
                    <ExportButton
                        headers={["Supplier Name", "Contact Person", "Phone", "Email", "Region", "Country", "Status"]}
                        rows={suppliers.map(s => [
                            s.name,
                            s.contact ?? "",
                            s.phone ?? "",
                            s.email ?? "",
                            s.region,
                            s.country,
                            s.status,
                        ])}
                        filename="all_suppliers"
                        sheetName="suppliers"

                    />
                </div>
                <Dialog open={open} onOpenChange={(open) => {
                    setOpen(open)
                    if (!open) {
                        setIsFormComplete(false)
                    }
                }}>
                    <Can resource="suppliers" action="create">
                        <DialogTrigger
                            render={
                                <Button disabled={!isOnline} className="flex items-center justify-center gap-2 px-4 py-2 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] styled-shape rounded-lg text-sm font-bold transition-colors shadow-sm md:ml-auto cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm">
                                    <Plus size={14} /> New Supplier
                                </Button>
                            }
                        />
                    </Can>
                    <DialogContent className="styled-shape rounded-lg">
                        {!isFormComplete && (
                            <DialogHeader className="flex flex-row gap-3 pt-3">
                                <div className="w-10 h-10 bg-[#214079]/15 styled-shape rounded-lg flex items-center justify-center">
                                    <Truck size={18} className="text-[#214079]" />
                                </div>
                                <div className="leading-2">
                                    <DialogTitle>Add Supplier</DialogTitle>
                                    <DialogDescription>Add and manage suppliers</DialogDescription>
                                </div>
                            </DialogHeader>
                        )}
                        <SupplierForm
                            mode="add"
                            onCompleteChange={setIsFormComplete}
                        />
                    </DialogContent>
                </Dialog>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                <InfoCard label="Total Suppliers" value={suppliers.length} color="text-foreground" loading={isLoading}/>
                <InfoCard label="Active" value={suppliers.filter(s => s.status === "active").length} color="text-emerald-500" loading={isLoading}/>
                <InfoCard label="Total Purchased" value={formatCurrency(suppliers.reduce((sum, s) => sum + (s.totalPurchased ?? 0), 0))} color="text-[#214079]" loading={isLoading}/>
            </div>

            <DataTable
                headers={["Supplier / Contact", "Location", "Phone Number", "Total Purchased", "Since", "Status", ""]}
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
                {(isLoading && suppliers.length === 0) ? (
                    Array.from({ length: pageSize }).map((_, index) => (
                        <tr key={index}>
                            <td className="px-4 py-3.5"><Skeleton className="h-5 w-28" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="h-5 w-20" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="h-5 w-24" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="h-5 w-24" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="h-5 w-10" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="h-5 w-20" /></td>
                            <td className="px-4 py-3.5"><Skeleton className="h-5 w-5" /></td>
                        </tr>
                    ))
                ) : (
                    paginatedItems.map((supplier) => (
                        <tr key={supplier.id} className="hover:bg-muted/20 transition-colors group">
                            <td className="px-4 py-3.5">
                                <div>
                                    <p className="text-sm font-semibold text-foreground max-w-50 truncate">{supplier.name}</p>
                                    <p className="text-xs text-muted-foreground truncate max-w-50">{supplier.contact}</p>
                                </div>
                            </td>
                            <td className="px-4 py-3.5">
                                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                    <MapPin size={14} className="shrink-0" />
                                    <span className="truncate max-w-37.5">{supplier.region}, {supplier.country}</span>
                                </div>
                            </td>
                            <td className="px-4 py-3.5 text-sm font-bold text-foreground font-mono">{supplier.phone}</td>
                            <td className="px-4 py-3.5 text-sm font-bold text-foreground font-mono">{formatCurrency(supplier.totalPurchased ?? 0)}</td>
                            <td className="px-4 py-3.5 text-xs text-muted-foreground truncate">{formatMonthYear(supplier.createdAt)}</td>
                            <td className="px-4 py-3.5">
                                {supplier.status === "active" && <Badge className="bg-emerald-500/10 text-emerald-600">Active</Badge>}
                                {supplier.status === "inactive" && <Badge className="bg-muted text-muted-foreground">Inactive</Badge>}
                            </td>
                            <td className="px-4 py-3.5">
                                <div className="flex items-center gap-1 opacity:100 lg:opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Dialog open={editSupplierId === supplier.id} onOpenChange={(open) => {
                                        setEditSupplierId(open ? supplier.id : null)
                                        if (!open) {
                                            setIsEditFormComplete(false)
                                        }
                                    }}>
                                        <Can resource="suppliers" action="edit">
                                            <DialogTrigger
                                                render={
                                                    <Button onClick={() => setEditSupplierId(supplier.id)} variant="ghost" size="icon-sm" title="Edit" className="dark:hover:bg-foreground/10 cursor-pointer">
                                                        <Edit2 size={12} />
                                                    </Button>
                                                }
                                            />
                                        </Can>
                                        <DialogContent>
                                            {!isEditFormComplete && (
                                                <DialogHeader>
                                                    <DialogTitle>Edit Supplier</DialogTitle>
                                                    <DialogDescription>Update supplier information</DialogDescription>
                                                </DialogHeader>
                                            )}
                                            <SupplierForm
                                                mode="edit"
                                                onCompleteChange={setIsEditFormComplete}
                                                onClose={() => {
                                                    setEditSupplierId(null)
                                                    setIsEditFormComplete(false)
                                                }}
                                                defaultValues={
                                                    {
                                                        id: supplier.id,
                                                        name: supplier.name,
                                                        contact: supplier.contact ?? "",
                                                        phone: supplier.phone ?? "",
                                                        email: supplier.email ?? "",
                                                        region: supplier.region,
                                                        country: supplier.country as Countries,
                                                        status: supplier.status as SupplierStatus
                                                    }
                                                }
                                            />
                                        </DialogContent>
                                    </Dialog>

                                    <Button
                                        variant="ghost"
                                        size="icon-sm"
                                        title="Mail"
                                        className="dark:hover:bg-foreground/10 cursor-pointer"
                                        onClick={() => window.open(`mailto:${supplier.email}`)}
                                    >
                                        <Mail size={12} />
                                    </Button>

                                    <AlertDialog open={deleteSupplierId === supplier.id} onOpenChange={(isOpen) => {
                                        if (!isOpen) setDeleteSupplierId(null)
                                    }}>
                                        <Can resource="suppliers" action="delete">
                                            <AlertDialogTrigger
                                                render={
                                                    <Button onClick={() => setDeleteSupplierId(supplier.id)} variant="destructive" size="icon-sm" title="Delete" className="cursor-pointer">
                                                        <Trash2 size={12} />
                                                    </Button>
                                                }
                                            />
                                        </Can>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>Delete Supplier</AlertDialogTitle>
                                                <AlertDialogDescription>Are you sure you want to delete this supplier? This action cannot be undone</AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel
                                                    disabled={removingSupplier}
                                                    className="cursor-pointer"
                                                >
                                                    Cancel
                                                </AlertDialogCancel>
                                                <Button
                                                    onClick={() => removeSupplierMutation(supplier.id)}
                                                    disabled={!isOnline || removingSupplier}
                                                    className="bg-destructive text-white hover:bg-destructive/90 cursor-pointer"
                                                >
                                                    {removingSupplier ? <Spinner className="h-4 w-4"/> : "Delete"}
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
                        <Truck size={22} className="text-muted-foreground" />
                    </div>
                    <p className="text-sm font-semibold text-foreground mb-1">No suppliers found</p>
                    <p className="text-xs text-muted-foreground">Try adjusting your search</p>
                </div>
            )}
        </div>
    );
}
export default SuppliersWrapper
