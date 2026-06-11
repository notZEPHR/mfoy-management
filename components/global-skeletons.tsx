import {Skeleton} from "@/components/ui/skeleton";
import {Button} from "@/components/ui/button";
import {CalendarDays, ChevronDown, ChevronRight, Download, Plus, Search, Upload, UserPlus, Lock, Smartphone, Key } from "lucide-react";
import {INVENTORY_FILTERS, ROOM_FILTERS} from "@/constants/utils";
import {Input} from "@/components/ui/input"

export const DashboardSkeleton = () => {
    return (
        <div className="space-y-5">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-36 rounded-xl p-5" />
                ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <Skeleton className="h-68 lg:col-span-2 rounded-xl p-5" />
                <Skeleton className="h-68 rounded-xl p-5" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="rounded-xl">
                    <Skeleton className="h-125 w-full rounded-xl" />
                </div>

                <div className="rounded-xl">
                    <Skeleton className="h-125 w-full rounded-xl" />
                </div>
            </div>
        </div>
    )
}

export const ReportSkeleton = () => {
    return (
        <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {Array.from({ length: 2 }).map((_, index) => (
                    <div key={index} className="rounded-xl">
                        <Skeleton className="h-80"/>
                    </div>
                ))}
            </div>

            <div className="rounded-xl">
                <Skeleton className="h-35"/>
            </div>
        </div>
    );
}

export const TeamSkeleton = () => {
    return (
        <div>
            <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
                <div className="flex items-center gap-2 bg-muted/50 rounded-xl px-3.5 py-0.5 border border-border flex-1 max-w-sm">
                    <Search size={14} className="text-muted-foreground" />
                    <Input
                        disabled
                        noRing
                        noBorder
                        placeholder="Search members..."
                        className="bg-transparent text-sm text-foreground placeholder:text-muted-foreground flex-1 outline-none"
                        aria-label="Search all members"
                    />
                </div>
                <Button disabled className="flex items-center justify-center gap-2 px-4 py-2 bg-[#C4A84C] hover:bg-[#B89840] text-[#1A1815] rounded-xl text-sm font-bold transition-colors shadow-sm md:ml-auto cursor-pointer">
                    <UserPlus size={14} /> Invite Member
                </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 6 }).map((_, index) => (
                    <Skeleton key={index} className="h-83 rounded-xl group"/>
                ))}
            </div>
        </div>
    );
}

export const SettingSkeleton = () => {
    return (
        <div className="space-y-4">
            <Skeleton className="h-50 rounded-xl p-6" />

            <div className="bg-card border border-red-500/15 rounded-xl p-6">
                <h3 className="text-sm font-bold text-foreground mb-1">Danger Zone</h3>
                <p className="text-xs text-muted-foreground mb-4">Permanently delete this organization and all its data.</p>
                <Button disabled className="w-full py-3 bg-card border border-red-500/30 text-red-500 hover:bg-red-500/8 font-bold text-sm transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none">
                    Delete Organization
                </Button>
            </div>
        </div>
    )
}

export const ProfileSkeleton = () => {
    return (
        <div className="max-w-2xl space-y-4">
            <Skeleton className="h-130 rounded-xl"/>
            <div className="bg-card border border-border rounded-xl p-6">
                <h3 className="text-sm font-bold text-foreground mb-5">Security</h3>
                <div className="space-y-3">
                    <Button
                        disabled
                        type="button"
                        variant="outline"
                        className="group flex h-auto w-full bg-card hover:bg-card cursor-pointer items-center justify-between rounded-xl border-border p-4 hover:border-[#C4A84C]/40"
                    >
                        <div className="flex items-center gap-3">
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 bg-muted rounded-lg flex items-center justify-center">
                                    <Lock size={14} className="text-muted-foreground" />
                                </div>
                                <div className="text-left">
                                    <p className="text-sm font-semibold text-foreground">Change password</p>
                                    <p className="text-xs text-muted-foreground">Last changed 3 months ago</p>
                                </div>
                            </div>
                        </div>

                        <ChevronRight
                            size={14}
                            className="text-muted-foreground transition-colors group-hover:text-[#C4A84C]"
                        />
                    </Button>

                    <Button
                        type="button"
                        variant="outline"
                        disabled
                        className="group flex h-auto w-full bg-card hover:bg-card cursor-pointer items-center justify-between rounded-xl border-border p-4 hover:border-[#C4A84C]/40"
                    >
                        <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
                                <Smartphone  size={14} className="text-muted-foreground" />
                            </div>

                            <div className="text-left">
                                <p className="text-sm font-semibold text-foreground">
                                    Two-factor authentication
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    Not enabled
                                </p>
                            </div>
                        </div>
                        <ChevronRight
                            size={14}
                            className="text-muted-foreground transition-colors group-hover:text-[#C4A84C]"
                        />
                    </Button>

                    <Button
                        type="button"
                        variant="outline"
                        disabled
                        className="group flex h-auto w-full bg-card hover:bg-card cursor-pointer items-center justify-between rounded-xl border-border p-4 hover:border-[#C4A84C]/40"
                    >
                        <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
                                <Key size={14} className="text-muted-foreground" />
                            </div>

                            <div className="text-left">
                                <p className="text-sm font-semibold text-foreground">
                                    Passkeys
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    0 passkeys configured
                                </p>
                            </div>
                        </div>
                        <ChevronRight
                            size={14}
                            className="text-muted-foreground transition-colors group-hover:text-[#C4A84C]"
                        />
                    </Button>
                </div>
            </div>
        </div>
    );
}

export const InventorySkeleton = () => {
    return (
        <div>
            <div className="flex flex-col md:flex-row gap-3 mb-5 items-stretch md:items-center">
                <div className="flex items-center gap-2 bg-muted/50 rounded-xl px-3.5 py-0.5 border border-border flex-1 max-w-sm">
                    <Search size={14} className="text-muted-foreground" />
                    <Input
                        disabled
                        noRing
                        noBorder
                        placeholder="Search inventory..."
                        className="bg-transparent text-sm text-foreground placeholder:text-muted-foreground flex-1 outline-none"
                        aria-label="Search all inventory"
                    />
                </div>
                {INVENTORY_FILTERS.map((f) => (
                    <Button
                        disabled
                        key={f.value}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors capitalize cursor-pointer whitespace-nowrap bg-muted text-muted-foreground hover:text-foreground hover:bg-muted"
                    >
                        {f.label}
                    </Button>
                ))}
                <Button disabled className="flex items-center justify-center gap-2 px-4 py-2 bg-[#C4A84C] hover:bg-[#B89840] text-[#1A1815] rounded-xl text-sm font-bold transition-colors shadow-sm md:ml-auto cursor-pointer">
                    <Plus size={14} /> <span className="md:inline">Add Item</span>
                </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                {Array.from({ length: 3 }).map((_, index) => (
                    <Skeleton key={index} className="h-20 rounded-xl p-4"/>
                ))}
            </div>

            <Skeleton className="h-150"/>
        </div>
    );
}

export const SupplierSkeleton = () => {
    return (
        <div>
            <div className="flex flex-col md:flex-row gap-3 mb-5 items-stretch md:items-center">
                <div className="flex items-center gap-2 bg-muted/50 rounded-xl px-3.5 py-0.5 border border-border flex-1 max-w-sm">
                    <Search size={14} className="text-muted-foreground" />
                    <Input
                        disabled
                        noRing
                        noBorder
                        placeholder="Search suppliers..."
                        className="bg-transparent text-sm text-foreground placeholder:text-muted-foreground flex-1 outline-none"
                        aria-label="Search all suppliers"
                    />
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 no-scrollbar">
                    <Button disabled className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground rounded-xl text-sm font-bold transition-colors cursor-pointer">
                        <Upload size={14} /> Import
                    </Button>
                    <Button disabled className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground rounded-xl text-sm font-bold transition-colors cursor-pointer">
                        <Download className="h-4 w-4" />Export
                    </Button>
                </div>
                <Button disabled className="flex items-center justify-center gap-2 px-4 py-2 bg-[#C4A84C] hover:bg-[#B89840] text-[#1A1815] rounded-xl text-sm font-bold transition-colors shadow-sm md:ml-auto cursor-pointer">
                    <Plus size={14} /> New Supplier
                </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                {Array.from({ length: 3 }).map((_, index) => (
                    <Skeleton key={index} className="h-20 rounded-xl p-4"/>
                ))}
            </div>

            <Skeleton className="h-150"/>
        </div>
    );
}

export const SalesSkeleton = () => {
    return (
        <div>
            <div className="flex flex-col md:flex-row gap-3 mb-5 items-stretch md:items-center">
                <div className="flex items-center gap-2 bg-muted/50 rounded-xl px-3.5 py-0.5 border border-border flex-1 max-w-sm">
                    <Search size={14} className="text-muted-foreground" />
                    <Input
                        disabled
                        noRing
                        noBorder
                        placeholder="Search sales..."
                        className="bg-transparent text-sm text-foreground placeholder:text-muted-foreground flex-1 outline-none"
                        aria-label="Search all sales"
                    />
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 no-scrollbar">
                    <Button
                        disabled
                        variant="outline"
                        className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground rounded-xl text-sm font-bold transition-colors cursor-pointer"
                    >
                        <CalendarDays size={14} />
                        All months
                        <ChevronDown size={12} className="text-muted-foreground" />
                    </Button>
                    <Button disabled className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground rounded-xl text-sm font-bold transition-colors cursor-pointer">
                        <Upload size={14} /> Import
                    </Button>
                    <Button disabled className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground rounded-xl text-sm font-bold transition-colors cursor-pointer">
                        <Download className="h-4 w-4" />Export
                    </Button>
                </div>
                <Button disabled className="flex items-center justify-center gap-2 px-4 py-2 bg-[#C4A84C] hover:bg-[#B89840] text-[#1A1815] rounded-xl text-sm font-bold transition-colors shadow-sm md:ml-auto cursor-pointer">
                    <Plus size={14} /> New Sale
                </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                {Array.from({ length: 3 }).map((_, index) => (
                    <Skeleton key={index} className="h-20 rounded-xl p-4"/>
                ))}
            </div>

            <Skeleton className="h-150"/>
        </div>
    );
}

export const ExpensesSkeleton = () => {
    return (
        <div>
            <div className="flex flex-col md:flex-row gap-3 mb-5 items-stretch md:items-center">
                <div className="flex items-center gap-2 bg-muted/50 rounded-xl px-3.5 py-0.5 border border-border flex-1 max-w-sm">
                    <Search size={14} className="text-muted-foreground" />
                    <Input
                        disabled
                        noRing
                        noBorder
                        placeholder="Search expenses..."
                        className="bg-transparent text-sm text-foreground placeholder:text-muted-foreground flex-1 outline-none"
                        aria-label="Search all expenses"
                    />
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 no-scrollbar">
                    <Button
                        disabled
                        variant="outline"
                        className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground rounded-xl text-sm font-bold transition-colors cursor-pointer"
                    >
                        <CalendarDays size={14} />
                        All months
                        <ChevronDown size={12} className="text-muted-foreground" />
                    </Button>
                    <Button disabled className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground rounded-xl text-sm font-bold transition-colors cursor-pointer">
                        <Upload size={14} /> Import
                    </Button>
                    <Button disabled className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground rounded-xl text-sm font-bold transition-colors cursor-pointer">
                        <Download className="h-4 w-4" />Export
                    </Button>
                </div>
                <Button disabled className="flex items-center justify-center gap-2 px-4 py-2 bg-[#C4A84C] hover:bg-[#B89840] text-[#1A1815] rounded-xl text-sm font-bold transition-colors shadow-sm md:ml-auto cursor-pointer">
                    <Plus size={14} /> New Expense
                </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-5">
                {Array.from({ length: 4 }).map((_, index) => (
                    <Skeleton key={index} className="h-20 rounded-xl p-4"/>
                ))}
            </div>

            <Skeleton className="h-150"/>
        </div>
    );
}

export const InvoicesSkeleton = () => {
    return (
        <div>
            <div className="flex flex-col md:flex-row gap-3 mb-5 items-stretch md:items-center">
                <div className="flex items-center gap-2 bg-muted/50 rounded-xl px-3.5 py-0.5 border border-border flex-1 max-w-sm">
                    <Search size={14} className="text-muted-foreground" />
                    <Input
                        disabled
                        noRing
                        noBorder
                        placeholder="Search invoices..."
                        className="bg-transparent text-sm text-foreground placeholder:text-muted-foreground flex-1 outline-none"
                        aria-label="Search all invoices"
                    />
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 no-scrollbar">
                    <Button
                        disabled
                        variant="outline"
                        className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground rounded-xl text-sm font-bold transition-colors cursor-pointer"
                    >
                        <CalendarDays size={14} />
                        All months
                        <ChevronDown size={12} className="text-muted-foreground" />
                    </Button>
                </div>
            </div>

            <Skeleton className="h-150"/>
        </div>
    );
}

export const RoomsSkeleton = () => {
    return (
        <div>
            <div className="flex flex-col md:flex-row gap-3 mb-5 items-stretch md:items-center">
                {ROOM_FILTERS.map((f) => (
                    <Button
                        disabled
                        key={f.value}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors capitalize cursor-pointer whitespace-nowrap bg-muted text-muted-foreground hover:text-foreground hover:bg-muted"
                    >
                        {f.label}
                    </Button>
                ))}
                <Button disabled className="flex items-center justify-center gap-2 px-4 py-2 bg-[#C4A84C] hover:bg-[#B89840] text-[#1A1815] rounded-xl text-sm font-bold transition-colors shadow-sm md:ml-auto cursor-pointer">
                    <Plus size={14} /> <span className="md:inline">Add Room</span>
                </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-5">
                {Array.from({ length: 4 }).map((_, index) => (
                    <Skeleton key={index} className="h-20 rounded-xl p-4"/>
                ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {Array.from({ length: 6 }).map((_, index) => (
                    <Skeleton key={index} className="h-83 rounded-xl group"/>
                ))}
            </div>
        </div>
    )
}

export const BookingSkeleton = () => {
    return (
        <div>
            <div className="flex items-center gap-3 mb-5 flex-wrap">
                <div className="flex items-center gap-2 bg-muted/50 rounded-xl px-3.5 py-0.5 border border-border flex-1 max-w-sm">
                    <Search size={14} className="text-muted-foreground" />
                    <Input
                        disabled
                        noRing
                        noBorder
                        placeholder="Search guest or room"
                        className="bg-transparent text-sm text-foreground placeholder:text-muted-foreground flex-1 outline-none"
                        aria-label="Search all sales"
                    />
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 no-scrollbar">
                    <Button
                        disabled
                        variant="outline"
                        className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground rounded-xl text-sm font-bold transition-colors cursor-pointer"
                    >
                        <CalendarDays size={14} />
                        All months
                        <ChevronDown size={12} className="text-muted-foreground" />
                    </Button>
                    <Button className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground rounded-xl text-sm font-bold transition-colors cursor-pointer">
                        <Upload size={14} /> Import
                    </Button>

                    <Button
                        disabled
                        type="button"
                        className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground rounded-xl text-sm font-bold transition-colors cursor-pointer"
                    >
                        <Download className="h-4 w-4" />
                        Export
                    </Button>
                </div>
                <Button disabled className="flex items-center justify-center gap-2 px-4 py-2 bg-[#C4A84C] hover:bg-[#B89840] text-[#1A1815] rounded-xl text-sm font-bold transition-colors shadow-sm md:ml-auto cursor-pointer">
                    <Plus size={14} /> <span className="md:inline">New Booking</span>
                </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                {Array.from({ length: 3 }).map((_, index) => (
                    <Skeleton key={index} className="h-20 rounded-xl p-4"/>
                ))}
            </div>

            <Skeleton className="h-150"/>
        </div>
    )
}

export const PaymentSkeleton = () => {
    return (
        <div>
            <div className="flex flex-col md:flex-row gap-3 mb-5 items-stretch md:items-center">
                <div className="flex items-center gap-2 bg-muted/50 rounded-xl px-3.5 py-0.5 border border-border flex-1 max-w-sm">
                    <Search size={14} className="text-muted-foreground" />
                    <Input
                        disabled
                        noRing
                        noBorder
                        placeholder="Search payments..."
                        className="bg-transparent text-sm text-foreground placeholder:text-muted-foreground flex-1 outline-none"
                        aria-label="Search all payments"
                    />
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 no-scrollbar">
                    <Button
                        disabled
                        variant="outline"
                        className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground rounded-xl text-sm font-bold transition-colors cursor-pointer"
                    >
                        <CalendarDays size={14} />
                        All months
                        <ChevronDown size={12} className="text-muted-foreground" />
                    </Button>
                    <Button
                        disabled
                        type="button"
                        className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground rounded-xl text-sm font-bold transition-colors cursor-pointer"
                    >
                        <Download className="h-4 w-4" />
                        Export
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
                {Array.from({ length: 2 }).map((_, index) => (
                    <Skeleton key={index} className="h-20 rounded-xl p-4"/>
                ))}
            </div>

            <Skeleton className="h-150"/>
        </div>
    )
}

export const ExpenditureSkeleton = () => {
    return (
        <div>
            <div className="flex flex-col md:flex-row gap-3 mb-5 items-stretch md:items-center">
                <div className="flex items-center gap-2 bg-muted/50 rounded-xl px-3.5 py-0.5 border border-border flex-1 max-w-sm">
                    <Search size={14} className="text-muted-foreground" />
                    <Input
                        disabled
                        noRing
                        noBorder
                        placeholder="Search expenses..."
                        className="bg-transparent text-sm text-foreground placeholder:text-muted-foreground flex-1 outline-none"
                        aria-label="Search all expenses"
                    />
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 no-scrollbar">
                    <Button
                        disabled
                        variant="outline"
                        className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground rounded-xl text-sm font-bold transition-colors cursor-pointer"
                    >
                        <CalendarDays size={14} />
                        All months
                        <ChevronDown size={12} className="text-muted-foreground" />
                    </Button>
                    <Button className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground rounded-xl text-sm font-bold transition-colors cursor-pointer">
                        <Upload size={14} /> Import
                    </Button>
                    <Button
                        disabled
                        type="button"
                        className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground rounded-xl text-sm font-bold transition-colors cursor-pointer"
                    >
                        <Download className="h-4 w-4" />
                        Export
                    </Button>
                </div>
                <Button disabled className="flex items-center justify-center gap-2 px-4 py-2 bg-[#C4A84C] hover:bg-[#B89840] text-[#1A1815] rounded-xl text-sm font-bold transition-colors shadow-sm md:ml-auto cursor-pointer">
                    <Plus size={14} /> New Expense
                </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                {Array.from({ length: 3 }).map((_, index) => (
                    <Skeleton key={index} className="h-20 rounded-xl p-4"/>
                ))}
            </div>

            <Skeleton className="h-150"/>
        </div>
    )
}