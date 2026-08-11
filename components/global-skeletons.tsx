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
                    <Skeleton key={i} className="h-36 styled-shape rounded-lg p-5" />
                ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <Skeleton className="h-68 lg:col-span-2 styled-shape rounded-lg p-5" />
                <Skeleton className="h-68 styled-shape rounded-lg p-5" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="styled-shape rounded-lg">
                    <Skeleton className="h-125 w-full styled-shape rounded-lg" />
                </div>

                <div className="styled-shape rounded-lg">
                    <Skeleton className="h-125 w-full styled-shape rounded-lg" />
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
                    <div key={index} className="styled-shape rounded-lg">
                        <Skeleton className="h-80"/>
                    </div>
                ))}
            </div>

            <div className="styled-shape rounded-lg">
                <Skeleton className="h-35"/>
            </div>
        </div>
    );
}

export const TeamSkeleton = () => {
    return (
        <div>
            <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
                <div className="flex items-center gap-2 bg-muted/50 styled-shape rounded-lg px-3.5 py-0.5 border border-border flex-1 max-w-sm">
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
                <Button disabled className="flex items-center justify-center gap-2 px-4 py-2 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] styled-shape rounded-lg text-sm font-bold transition-colors shadow-sm md:ml-auto cursor-pointer">
                    <UserPlus size={14} /> Add Staff
                </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 6 }).map((_, index) => (
                    <Skeleton key={index} className="h-83 styled-shape rounded-lg group"/>
                ))}
            </div>
        </div>
    );
}

export const SettingSkeleton = () => {
    return (
        <div className="space-y-4">
            <Skeleton className="h-50 styled-shape rounded-lg p-6" />

            <div className="bg-card border border-red-500/15 styled-shape rounded-lg p-6">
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
            <Skeleton className="h-130 styled-shape rounded-lg"/>
            <div className="bg-card border border-border styled-shape rounded-lg p-6">
                <h3 className="text-sm font-bold text-foreground mb-5">Security</h3>
                <div className="space-y-3">
                    <Button
                        disabled
                        type="button"
                        variant="outline"
                        className="group flex h-auto w-full bg-card hover:bg-card cursor-pointer items-center justify-between styled-shape rounded-lg border-border p-4 hover:border-[#214079]/40"
                    >
                        <div className="flex items-center gap-3">
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 bg-muted rounded-lg flex items-center justify-center">
                                    <Lock size={14} className="text-muted-foreground" />
                                </div>
                                <div className="text-left">
                                    <p className="text-sm font-semibold text-foreground">Change password</p>
                                    <Skeleton className="h-2 w-25 mt-1"/>
                                </div>
                            </div>
                        </div>

                        <ChevronRight
                            size={14}
                            className="text-muted-foreground transition-colors group-hover:text-[#214079]"
                        />
                    </Button>

                    <Button
                        type="button"
                        variant="outline"
                        disabled
                        className="group flex h-auto w-full bg-card hover:bg-card cursor-pointer items-center justify-between styled-shape rounded-lg border-border p-4 hover:border-[#214079]/40"
                    >
                        <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
                                <Smartphone  size={14} className="text-muted-foreground" />
                            </div>

                            <div className="text-left">
                                <p className="text-sm font-semibold text-foreground">
                                    Two-factor authentication
                                </p>
                                <Skeleton className="h-2 w-25 mt-1"/>
                            </div>
                        </div>
                        <ChevronRight
                            size={14}
                            className="text-muted-foreground transition-colors group-hover:text-[#214079]"
                        />
                    </Button>

                    <Button
                        type="button"
                        variant="outline"
                        disabled
                        className="group flex h-auto w-full bg-card hover:bg-card cursor-pointer items-center justify-between styled-shape rounded-lg border-border p-4 hover:border-[#214079]/40"
                    >
                        <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
                                <Key size={14} className="text-muted-foreground" />
                            </div>

                            <div className="text-left">
                                <p className="text-sm font-semibold text-foreground">
                                    Passkeys
                                </p>
                                <Skeleton className="h-2 w-25 mt-1"/>
                            </div>
                        </div>
                        <ChevronRight
                            size={14}
                            className="text-muted-foreground transition-colors group-hover:text-[#214079]"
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
                <div className="flex items-center gap-2 bg-muted/50 styled-shape rounded-lg px-3.5 py-0.5 border border-border flex-1 max-w-sm">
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
                <Button disabled className="flex items-center justify-center gap-2 px-4 py-2 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] styled-shape rounded-lg text-sm font-bold transition-colors shadow-sm md:ml-auto cursor-pointer">
                    <Plus size={14} /> <span className="md:inline">Add Item</span>
                </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                {Array.from({ length: 3 }).map((_, index) => (
                    <Skeleton key={index} className="h-20 styled-shape rounded-lg p-4"/>
                ))}
            </div>

            <Skeleton className="h-150"/>
        </div>
    );
}

export const InventoryTypeSkeleton = () => {
    return (
        <div>
            <div className="flex flex-col md:flex-row gap-3 mb-5 items-stretch md:items-center">
                <div className="flex items-center gap-2 bg-muted/50 styled-shape rounded-lg px-3.5 py-0.5 border border-border flex-1 max-w-sm">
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
                <Button disabled className="flex items-center justify-center gap-2 px-4 py-2 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] styled-shape rounded-lg text-sm font-bold transition-colors shadow-sm md:ml-auto cursor-pointer">
                    <Plus size={14} /> <span className="md:inline">New type</span>
                </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                {Array.from({ length: 1 }).map((_, index) => (
                    <Skeleton key={index} className="h-20 styled-shape rounded-lg p-4"/>
                ))}
            </div>

            <Skeleton className="h-150"/>
        </div>
    );
}

export const LodgeInventorySkeleton = () => {
    return (
        <div>
            <div className="flex flex-col md:flex-row gap-3 mb-5 items-stretch md:items-center">
                <div className="flex items-center gap-2 bg-muted/50 styled-shape rounded-lg px-3.5 py-0.5 border border-border flex-1 max-w-sm">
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
                <Button disabled className="flex items-center justify-center gap-2 px-4 py-2 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] styled-shape rounded-lg text-sm font-bold transition-colors shadow-sm md:ml-auto cursor-pointer">
                    <Plus size={14} /> <span className="md:inline">New Item</span>
                </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                {Array.from({ length: 3 }).map((_, index) => (
                    <Skeleton key={index} className="h-20 styled-shape rounded-lg p-4"/>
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
                <div className="flex items-center gap-2 bg-muted/50 styled-shape rounded-lg px-3.5 py-0.5 border border-border flex-1 max-w-sm">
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
                    <Button disabled className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground styled-shape rounded-lg text-sm font-bold transition-colors cursor-pointer">
                        <Upload size={14} /> Import
                    </Button>
                    <Button disabled className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground styled-shape rounded-lg text-sm font-bold transition-colors cursor-pointer">
                        <Download className="h-4 w-4" />Export
                    </Button>
                </div>
                <Button disabled className="flex items-center justify-center gap-2 px-4 py-2 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] styled-shape rounded-lg text-sm font-bold transition-colors shadow-sm md:ml-auto cursor-pointer">
                    <Plus size={14} /> New Supplier
                </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                {Array.from({ length: 3 }).map((_, index) => (
                    <Skeleton key={index} className="h-20 styled-shape rounded-lg p-4"/>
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
                <div className="flex items-center gap-2 bg-muted/50 styled-shape rounded-lg px-3.5 py-0.5 border border-border flex-1 max-w-sm">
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
                        className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground styled-shape rounded-lg text-sm font-bold transition-colors cursor-pointer"
                    >
                        <CalendarDays size={14} />
                        All months
                        <ChevronDown size={12} className="text-muted-foreground" />
                    </Button>
                    <Button disabled className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground styled-shape rounded-lg text-sm font-bold transition-colors cursor-pointer">
                        <Upload size={14} /> Import
                    </Button>
                    <Button disabled className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground styled-shape rounded-lg text-sm font-bold transition-colors cursor-pointer">
                        <Download className="h-4 w-4" />Export
                    </Button>
                </div>
                <Button disabled className="flex items-center justify-center gap-2 px-4 py-2 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] styled-shape rounded-lg text-sm font-bold transition-colors shadow-sm md:ml-auto cursor-pointer">
                    <Plus size={14} /> New Sale
                </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                {Array.from({ length: 3 }).map((_, index) => (
                    <Skeleton key={index} className="h-20 styled-shape rounded-lg p-4"/>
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
                <div className="flex items-center gap-2 bg-muted/50 styled-shape rounded-lg px-3.5 py-0.5 border border-border flex-1 max-w-sm">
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
                        className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground styled-shape rounded-lg text-sm font-bold transition-colors cursor-pointer"
                    >
                        <CalendarDays size={14} />
                        All months
                        <ChevronDown size={12} className="text-muted-foreground" />
                    </Button>
                    <Button disabled className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground styled-shape rounded-lg text-sm font-bold transition-colors cursor-pointer">
                        <Upload size={14} /> Import
                    </Button>
                    <Button disabled className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground styled-shape rounded-lg text-sm font-bold transition-colors cursor-pointer">
                        <Download className="h-4 w-4" />Export
                    </Button>
                </div>
                <Button disabled className="flex items-center justify-center gap-2 px-4 py-2 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] styled-shape rounded-lg text-sm font-bold transition-colors shadow-sm md:ml-auto cursor-pointer">
                    <Plus size={14} /> New Expense
                </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-5">
                {Array.from({ length: 4 }).map((_, index) => (
                    <Skeleton key={index} className="h-20 styled-shape rounded-lg p-4"/>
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
                <div className="flex items-center gap-2 bg-muted/50 styled-shape rounded-lg px-3.5 py-0.5 border border-border flex-1 max-w-sm">
                    <Search size={14} className="text-muted-foreground" />
                    <Input
                        disabled
                        noRing
                        noBorder
                        placeholder="Search by customer or number..."
                        className="bg-transparent text-sm text-foreground placeholder:text-muted-foreground flex-1 outline-none"
                        aria-label="Search all invoices"
                    />
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 no-scrollbar">
                    <Button
                        disabled
                        variant="outline"
                        className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground styled-shape rounded-lg text-sm font-bold transition-colors cursor-pointer"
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
                        className="px-3 py-1.5 styled-shape rounded-lg text-xs font-semibold transition-colors capitalize cursor-pointer whitespace-nowrap"
                    >
                        {f.label}
                    </Button>
                ))}
                <Button disabled className="styled-shape rounded-lg flex items-center justify-center gap-2 px-4 py-2 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] text-sm font-bold transition-colors">
                    <Plus size={14} /> <span className="md:inline">Add Room</span>
                </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-5">
                {Array.from({ length: 4 }).map((_, index) => (
                    <Skeleton key={index} className="h-20 styled-shape rounded-lg p-4"/>
                ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 6 }).map((_, index) => (
                    <Skeleton key={index} className="h-83 styled-shape rounded-lg group"/>
                ))}
            </div>
        </div>
    )
}

export const BookingSkeleton = () => {
    return (
        <div>
            <div className="flex items-center gap-3 mb-5 flex-wrap">
                <div className="flex items-center gap-2 bg-muted/50 styled-shape rounded-lg px-3.5 py-0.5 border border-border flex-1 max-w-sm">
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
                        className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground styled-shape rounded-lg text-sm font-bold transition-colors cursor-pointer"
                    >
                        <CalendarDays size={14} />
                        All months
                        <ChevronDown size={12} className="text-muted-foreground" />
                    </Button>
                    <Button className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground styled-shape rounded-lg text-sm font-bold transition-colors cursor-pointer">
                        <Upload size={14} /> Import
                    </Button>

                    <Button
                        disabled
                        type="button"
                        className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground styled-shape rounded-lg text-sm font-bold transition-colors cursor-pointer"
                    >
                        <Download className="h-4 w-4" />
                        Export
                    </Button>
                </div>
                <Button disabled className="flex items-center justify-center gap-2 px-4 py-2 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] styled-shape rounded-lg text-sm font-bold transition-colors shadow-sm md:ml-auto cursor-pointer">
                    <Plus size={14} /> <span className="md:inline">New Booking</span>
                </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                {Array.from({ length: 3 }).map((_, index) => (
                    <Skeleton key={index} className="h-20 styled-shape rounded-lg p-4"/>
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
                <div className="flex items-center gap-2 bg-muted/50 styled-shape rounded-lg px-3.5 py-0.5 border border-border flex-1 max-w-sm">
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
                        className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground styled-shape rounded-lg text-sm font-bold transition-colors cursor-pointer"
                    >
                        <CalendarDays size={14} />
                        All months
                        <ChevronDown size={12} className="text-muted-foreground" />
                    </Button>
                    <Button
                        disabled
                        type="button"
                        className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground styled-shape rounded-lg text-sm font-bold transition-colors cursor-pointer"
                    >
                        <Download className="h-4 w-4" />
                        Export
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
                {Array.from({ length: 2 }).map((_, index) => (
                    <Skeleton key={index} className="h-20 styled-shape rounded-lg p-4"/>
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
                <div className="flex items-center gap-2 bg-muted/50 styled-shape rounded-lg px-3.5 py-0.5 border border-border flex-1 max-w-sm">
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
                        className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground styled-shape rounded-lg text-sm font-bold transition-colors cursor-pointer"
                    >
                        <CalendarDays size={14} />
                        All months
                        <ChevronDown size={12} className="text-muted-foreground" />
                    </Button>
                    <Button className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground styled-shape rounded-lg text-sm font-bold transition-colors cursor-pointer">
                        <Upload size={14} /> Import
                    </Button>
                    <Button
                        disabled
                        type="button"
                        className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground styled-shape rounded-lg text-sm font-bold transition-colors cursor-pointer"
                    >
                        <Download className="h-4 w-4" />
                        Export
                    </Button>
                </div>
                <Button disabled className="flex items-center justify-center gap-2 px-4 py-2 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] styled-shape rounded-lg text-sm font-bold transition-colors shadow-sm md:ml-auto cursor-pointer">
                    <Plus size={14} /> New Expense
                </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                {Array.from({ length: 3 }).map((_, index) => (
                    <Skeleton key={index} className="h-20 styled-shape rounded-lg p-4"/>
                ))}
            </div>

            <Skeleton className="h-150"/>
        </div>
    )
}

export const BarChartSkeleton = () => {
    return (
        <div style={{ height: 210 }} className="flex items-end justify-between gap-2 px-2 pt-4">
            {Array.from({ length: 12 }).map((_, i) => {
                const heights = [55, 40, 70, 50, 80, 65, 75, 45, 85, 60, 90, 72]
                return (
                    <Skeleton
                        key={i}
                        className="flex-1 styled-shape rounded-lg"
                        style={{ height: `${heights[i]}%` }}
                    />
                )
            })}
        </div>
    )
}

export const LineChartSkeleton = () => {
    return (
        <div style={{ height: 210 }} className="flex items-center justify-center px-2">
            <svg width="100%" height="160" viewBox="0 0 400 160" preserveAspectRatio="none" className="animate-pulse">
                <polyline
                    points="0,120 36,90 73,100 109,60 145,75 182,40 218,55 255,30 291,50 327,20 364,35 400,15"
                    fill="none"
                    stroke="var(--muted-foreground)"
                    strokeOpacity="0.25"
                    strokeWidth="3"
                />
                <polyline
                    points="0,140 36,130 73,135 109,115 145,125 182,105 218,118 255,100 291,112 327,95 364,108 400,90"
                    fill="none"
                    stroke="var(--muted-foreground)"
                    strokeOpacity="0.15"
                    strokeWidth="3"
                />
            </svg>
        </div>
    )
}

const RoleCardSkeleton = () => (
    <div className="bg-card shadow-md styled-shape rounded-lg p-3.5">
        <div className="flex items-start gap-3">
            <Skeleton className="w-8 h-8 styled-shape rounded-lg shrink-0" />
            <div className="flex-1 space-y-2">
                <Skeleton className="h-3.5 w-24 styled-shape rounded" />
                <Skeleton className="h-2.5 w-full styled-shape rounded" />
                <Skeleton className="h-2.5 w-16 styled-shape rounded mt-1" />
            </div>
        </div>
    </div>
)

const MatrixGroupSkeleton = ({rows}: {rows: number}) => (
    <div className="bg-card shadow-md styled-shape rounded-lg overflow-hidden">
        <div className="px-4 py-2.5 border-b border-border bg-muted/30">
            <Skeleton className="h-2.5 w-20 styled-shape rounded" />
        </div>
        {/* header row */}
        <div className="flex items-center justify-between px-4 py-2 border-b border-border">
            <Skeleton className="h-2.5 w-16 styled-shape rounded" />
            <div className="flex items-center gap-6">
                {Array.from({length: 5}).map((_, i) => (
                    <Skeleton key={i} className="h-2.5 w-8 styled-shape rounded" />
                ))}
            </div>
        </div>
        {/* resource rows */}
        {Array.from({length: rows}).map((_, i) => (
            <div key={i} className="flex items-center justify-between px-4 py-2.5 border-b border-border last:border-b-0">
                <div className="space-y-1.5">
                    <Skeleton className="h-3 w-28 styled-shape rounded" />
                    <Skeleton className="h-2 w-40 styled-shape rounded" />
                </div>
                <div className="flex items-center gap-6">
                    {Array.from({length: 5}).map((_, j) => (
                        <Skeleton key={j} className="w-5 h-5 styled-shape rounded-md" />
                    ))}
                </div>
            </div>
        ))}
    </div>
)

export const RolesSkeleton = () => {
    return (
        <div className="space-y-5">
            {/* Header */}
            <div className="space-y-1.5">
                <Skeleton className="h-4 w-40 styled-shape rounded" />
                <Skeleton className="h-3 w-72 styled-shape rounded" />
            </div>

            <div className="grid lg:grid-cols-[300px_1fr] gap-5 items-start">
                {/* Role list */}
                <div className="space-y-2">
                    {Array.from({length: 3}).map((_, i) => (
                        <RoleCardSkeleton key={i} />
                    ))}
                </div>

                {/* Detail + matrix */}
                <div className="space-y-4">
                    <div className="bg-card shadow-md styled-shape rounded-lg p-4">
                        <div className="space-y-2">
                            <Skeleton className="h-4 w-24 styled-shape rounded" />
                            <Skeleton className="h-3 w-56 styled-shape rounded" />
                        </div>
                        <div className="flex items-center justify-between gap-3 mt-3 pt-3 border-t border-border">
                            <div className="flex -space-x-2">
                                {Array.from({length: 3}).map((_, i) => (
                                    <Skeleton key={i} className="w-6 h-6 rounded-full ring-2 ring-card" />
                                ))}
                            </div>
                            <Skeleton className="h-2.5 w-24 styled-shape rounded" />
                        </div>
                    </div>

                    <MatrixGroupSkeleton rows={5} />
                    <MatrixGroupSkeleton rows={4} />
                </div>
            </div>
        </div>
    )
}