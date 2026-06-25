import {
    AlertTriangle,
    ArrowDownLeft,
    ArrowUpLeft,
    Bed,
    Boxes,
    Calendar,
    CreditCard, DollarSign,
    Receipt,
    ShoppingCart,
    Truck,
    Users, Wrench,
    X
} from "lucide-react";
import {
    CategoryData,
    RevenueExpenseData,
    Notification,
    SaleTransaction,
} from "@/types/utils";
import React from "react";
import {notificationType, organization} from "@/drizzle/schema"
import { InferSelectModel } from "drizzle-orm"

export type Organization = InferSelectModel<typeof organization>

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]

export const ORGANIZATION_TYPE = [
    {label: "Hardware", value: "hardware"},
    {label: "Lodge", value: "lodge"},
]

export const INVENTORY_FILTERS = [
    {label: "All", value: "all"},
    {label: "In Stock", value: "in-stock"},
    {label: "Low Stock", value: "low-stock"},
    {label: "Out of stock", value: "out-of-stock"},
]

export const ROOM_FILTERS = [
    {label: "All Rooms", value: "all"},
    {label: "Available", value: "available"},
    {label: "Occupied", value: "occupied"},
    {label: "Maintenance", value: "maintenance"},
    {label: "Self Contained", value: "self-contained"},
    {label: "Single", value: "single"},
]

export const ROOM_TYPES = [
    {label: "Self Contained", value: "self-contained"},
    {label: "Single", value: "single"},
]

export const ROOM_STATUS = [
    {label: "Available", value: "available"},
    {label: "Occupied", value: "occupied"},
    {label: "Maintenance", value: "maintenance"},
]

export const BOOKING_STATUS = [
    {label: "Checked In", value: "checked-in"},
    {label: "Reserved", value: "reserved"},
    {label: "Checked Out", value: "checked-out"},
    {label: "Cancelled", value: "cancelled"},
]

export const MAINTENANCE_TYPES = [
    {label: "Plumbing", value: "plumbing"},
    {label: "Electrical", value: "electrical"},
    {label: "HVAC", value: "hvac"},
    {label: "Carpentry", value: "carpentry"},
    {label: "Other", value: "other"},
]

export const PAYMENT_METHODS = [
    {label: "Cash", value: "cash"},
    {label: "Mobile", value: "mobile"},
    {label: "Bank", value: "bank"}
]

export const VIEW_META: Record<string, string> = {
    dashboard: "Dashboard",
    inventory: "Inventory",
    suppliers: "Suppliers",
    sales: "Sales",
    expenses: "Expenses",
    invoices: "Invoices",
    rooms: "Room Management",
    bookings: "Bookings",
    payments: "Payments",
    expenditures: "Expenses",
    reports: "Reports",
    team: "Team Members",
    roles: "Roles & Permissions",
    audit: "Audit Log",
    settings: "Settings",
    profile: "Profile",
};

export const NOTIFICATIONS: Notification[] = [
    { id: "1", type: "booking", message: "New booking BK-8820 confirmed for Amelia Rosewood", time: "2 min ago", read: false },
    { id: "2", type: "payment", message: "Payment of $2,250 received from James Worthington", time: "18 min ago", read: true },
    { id: "3", type: "alert", message: "Low stock alert: 3/4\" Copper Pipe below reorder point", time: "1 hr ago", read: true },
    { id: "4", type: "checkout", message: "William Ashby checked out from Forest View Double 202", time: "3 hr ago", read: false },
    { id: "5", type: "maintenance", message: "Room 202 marked for maintenance by Marcus Webb", time: "Yesterday", read: false },
];

export const REVENUE_DATA: RevenueExpenseData[] = [
    { id: "1", month: "Jan", revenue: 42800, expenses: 28400 },
    { id: "2", month: "Feb", revenue: 38200, expenses: 25100 },
    { id: "3", month: "Mar", revenue: 54600, expenses: 31200 },
    { id: "4", month: "Apr", revenue: 47900, expenses: 29800 },
    { id: "5", month: "May", revenue: 63400, expenses: 38600 },
    { id: "6", month: "Jun", revenue: 71200, expenses: 42300 },
    { id: "7", month: "Jul", revenue: 68800, expenses: 40100 },
    { id: "8", month: "Aug", revenue: 79400, expenses: 44700 },
    { id: "9", month: "Sep", revenue: 84200, expenses: 47800 },
    { id: "10", month: "Oct", revenue: 91600, expenses: 51200 },
    { id: "11", month: "Nov", revenue: 87300, expenses: 48900 },
    { id: "12", month: "Dec", revenue: 98500, expenses: 55300 },
];

export const SALES_CATEGORY_DATA: CategoryData[] = [
    { id:"1", name: "Bulk Materials", value: 38, color: "#C4A84C" },
    { id:"2", name: "Finishing Materials", value: 22, color: "#5C7A58" },
    { id:"3", name: "Electrical Materials", value: 18, color: "#C4A882" },
    { id:"4", name: "Plumbing Materials", value: 12, color: "#8B6B3D" },
    { id:"5", name: "Tools", value: 10, color: "#7A9476" },
];

export const INVOICES = [
    { id: "1", ref: "INV-2026-0542", date: "Jun 1, 2026", client: "Mountain View Construction", amount: 2840.50, due: "Jun 15, 2026", items: 8 },
    { id: "2", ref: "INV-2026-0541", date: "May 31, 2026", client: "ABC Plumbing Services", amount: 456.75, due: "Jun 14, 2026", items: 12 },
    { id: "3", ref: "INV-2026-0540", date: "May 30, 2026", client: "Skyline Builders", amount: 5640.25, due: "Jun 13, 2026", items: 18 },
    { id: "4", ref: "INV-2026-0539", date: "May 28, 2026", client: "Pacific Construction Group", amount: 3285.75, due: "Jun 11, 2026", items: 9 },
    { id: "5", ref: "INV-2026-0538", date: "May 25, 2026", client: "Elite Contractors LLC", amount: 8920.00, due: "Jun 8, 2026", items: 15 },
    { id: "6", ref: "INV-2026-0537", date: "May 22, 2026", client: "Riverside Renovators", amount: 1240.50, due: "Jun 5, 2026", items: 5 },
    { id: "7", ref: "INV-2026-0536", date: "May 20, 2026", client: "Home Improvement Pro", amount: 6785.90, due: "Jun 3, 2026", items: 22 },
    { id: "8", ref: "INV-2026-0535", date: "May 18, 2026", client: "Summit Contractors", amount: 12450.00, due: "Jun 1, 2026", items: 28 },
];

export const activityIcons: Record<string, React.ElementType> = {
    roomCreated: Bed,
    roomUpdated: Bed,
    roomDeleted: Bed,
    bookingCreated: Calendar,
    bookingUpdated: Calendar,
    bookingCancelled: X,
    expenseCreated: Receipt,
    expenseUpdated: Receipt,
    expenseDeleted: Receipt,
    staffCreated: Users,
    staffUpdated: Users,
    staffDeleted: Users,
    supplierCreated: Truck,
    supplierUpdated: Truck,
    supplierDeleted: Truck,
    inventoryCreated: Boxes,
    inventoryUpdated: Boxes,
    inventoryDeleted: Boxes,
    saleCreated: ShoppingCart,
    saleUpdated: ShoppingCart,
    saleDeleted: ShoppingCart,
    checkIn: ArrowDownLeft,
    checkOut: ArrowUpLeft,
    maintenanceCreated: Wrench,
    maintenanceResolved: Wrench,
    alert: AlertTriangle,
    payment: CreditCard,
};

export const activityColors: Record<string, string> = {
    roomCreated: "bg-emerald-500/10 text-emerald-500",
    roomUpdated: "bg-[#214079]/15 text-[#214079]",
    roomDeleted: "bg-red-500/10 text-red-500",
    bookingCreated: "bg-emerald-500/10 text-emerald-500",
    bookingUpdated: "bg-[#214079]/15 text-[#214079]",
    bookingCancelled: "bg-red-500/10 text-red-500",
    expenseCreated: "bg-emerald-500/10 text-emerald-500",
    expenseUpdated: "bg-[#214079]/15 text-[#214079]",
    expenseDeleted: "bg-red-500/10 text-red-500",
    staffCreated: "bg-emerald-500/10 text-emerald-500",
    staffUpdated: "bg-[#214079]/15 text-[#214079]",
    staffDeleted: "bg-red-500/10 text-red-500",
    supplierCreated: "bg-emerald-500/10 text-emerald-500",
    supplierUpdated: "bg-[#214079]/15 text-[#214079]",
    supplierDeleted: "bg-red-500/10 text-red-500",
    inventoryCreated: "bg-emerald-500/10 text-emerald-500",
    inventoryUpdated: "bg-[#214079]/15 text-[#214079]",
    inventoryDeleted: "bg-red-500/10 text-red-500",
    saleCreated: "bg-emerald-500/10 text-emerald-500",
    saleUpdated: "bg-[#214079]/15 text-[#214079]",
    saleDeleted: "bg-red-500/10 text-red-500",
    checkIn: "bg-emerald-500/10 text-emerald-500",
    checkOut: "bg-emerald-500/10 text-emerald-500",
    maintenanceCreated: "bg-amber-500/10 text-amber-500",
    maintenanceResolved: "bg-emerald-500/10 text-emerald-500",
    alert: "bg-red-500/10 text-red-500",
    payment: "bg-blue-500/10 text-blue-500",
};

export const getStats = (orgType: string) => {
    if (orgType === "hardware") {
        return [
            { key: "revenue",   title: "Monthly Revenue",  changeLabel: "vs last month", icon: DollarSign,    accent: false, type: "currency" },
            { key: "expenses",  title: "Monthly Expenses", changeLabel: "vs last month", icon: ShoppingCart,  accent: false, type: "currency" },
            { key: "netProfit", title: "Net Profit",       changeLabel: "vs last month", icon: DollarSign,    accent: false, type: "currency", signed: true },
            { key: "lowStock",  title: "Low Stock Items",  changeLabel: "vs last week",  icon: AlertTriangle, accent: false, type: "number" },
        ]
    } else if (orgType === "lodge") {
        return [
            { key: "revenue",   title: "Monthly Revenue",  changeLabel: "vs last month", icon: DollarSign,   accent: false, type: "currency" },
            { key: "expenses",  title: "Monthly Expenses", changeLabel: "vs last month", icon: ShoppingCart, accent: false, type: "currency" },
            { key: "netProfit", title: "Net Profit",       changeLabel: "vs last month", icon: DollarSign,   accent: false, type: "currency", signed: true },
            { key: "bookings",  title: "Total Bookings",   changeLabel: "vs last month", icon: Calendar,     accent: false, type: "number" },
        ]
    }
    return []
}

export const SALES_TRANSACTIONS: SaleTransaction[] = [
    { id: "1", date: "2026-06-01", product: "Milwaukee M18 FUEL Drill Driver", category: "bulk", quantity: 100, measurement: "bgs", total: 2200000, payment: "card", status: "completed" },
    { id: "2", date: "2026-06-01", product: '"3/4" Copper Pipe 10ft', category: "plumbing", quantity: 10, measurement: "m", total: 84799, payment: "cash", status: "completed" },
    { id: "3", date: "2026-05-31", product: "DeWalt 7-1/4\" Circular Saw", category: "bulk", quantity: 12, measurement: "bgs", total: 45675, payment: "invoice", status: "pending" },
    { id: "4", date: "2026-05-31", product: "Portland Cement 94lb Bag", category: "bulk", quantity: 5, measurement: "bgs", total: 162500, payment: "card", status: "completed" },
    { id: "5", date: "2026-05-31", product: "Hilti HX 6mm Anchors (100pk)", category: "bulk", quantity: 2, measurement: "pc", total: 508998, payment: "cash", status: "completed" },
    { id: "6", date: "2026-05-30", product: "Schlage B60N Deadbolt Lock", category: "others", quantity: 18, measurement: "kg", total: 15645, payment: "invoice", status: "completed" },
    { id: "7", date: "2026-05-30", product: "Bosch 1/2\" Impact Driver Kit", category: "others", quantity: 6, measurement: "m", total: 92450, payment: "card", status: "pending" },
    { id: "8", date: "2026-05-30", product: "PVC Schedule 40 Elbow 1.5\"", category: "others", quantity: 9, measurement: "m", total: 28575, payment: "invoice", status: "completed" },
    { id: "9", date: "2026-05-30", product: "Stanley FatMax Tape 25ft", category: "others", quantity: 9, measurement: "m", total: 28575, payment: "invoice", status: "completed" },
    { id: "10", date: "2026-05-30", product: "Quikrete 80lb Concrete Mix", category: "others", quantity: 9, measurement: "m", total: 28575, payment: "invoice", status: "completed" },
    { id: "11", date: "2026-05-30", product: "Fluke 117 Electrician's Multimeter", category: "others", quantity: 9, measurement: "m", total: 28575, payment: "invoice", status: "completed" },
    { id: "12", date: "2026-05-30", product: "Romex 12/2 NM-B Wire 250ft", category: "others", quantity: 9, measurement: "m", total: 28575, payment: "invoice", status: "completed" },
    { id: "13", date: "2026-05-30", product: "Honeywell T6 Pro Thermostat", category: "others", quantity: 9, measurement: "m", total: 28575, payment: "invoice", status: "completed" },
    { id: "14", date: "2026-05-30", product: "Concrete Anchor Sleeve 1/2\"", category: "others", quantity: 9, measurement: "m", total: 28575, payment: "invoice", status: "completed" },
    { id: "15", date: "2026-05-30", product: "Panduit Cable Tie 11\" (100pk)", category: "others", quantity: 9, measurement: "m", total: 28575, payment: "invoice", status: "completed" },
    { id: "16", date: "2026-05-30", product: "Kwikset 980 Single Cylinder Deadbolt", category: "others", quantity: 9, measurement: "m", total: 28575, payment: "invoice", status: "completed" },
    { id: "17", date: "2026-05-30", product: "Ridgid 18V Oscillating Multi-Tool", category: "others", quantity: 9, measurement: "m", total: 28575, payment: "invoice", status: "completed" },
    { id: "18", date: "2026-05-30", product: "CPVC Coupling 3/4\" (10pk)", category: "others", quantity: 9, measurement: "m", total: 28575, payment: "invoice", status: "completed" },
    { id: "19", date: "2026-05-30", product: "Klein Tools 9-in-1 Screwdriver", category: "others", quantity: 9, measurement: "m", total: 28575, payment: "invoice", status: "completed" },
    { id: "20", date: "2026-05-30", product: "Sakrete 60lb Sand Mix", category: "others", quantity: 9, measurement: "m", total: 28575, payment: "invoice", status: "completed" },
];

export const HARDWARE_EXPENSES_TRANSACTION = [
    { id: "1", type: "purchase", date: "May 28, 2026", receiver: "Milwaukee Tool Co.", description: "5", amount: 6840.00 },
    { id: "2", type: "expense", date: "May 27, 2026", receiver: "Western Pipe Supply", description: "4", amount: 3250.50 },
    { id: "3", type: "salary", date: "May 25, 2026", receiver: "Sarah Mitchell", description: "", amount: 4920.00 },
    { id: "4", type: "purchase", date: "May 24, 2026", receiver: "Hilti Corporation", description: "2", amount: 8450.75 },
    { id: "5", type: "expense", date: "May 22, 2026", receiver: "Bosch Power Tools", description: "2", amount: 5680.00 },
    { id: "6", type: "expense", date: "May 20, 2026", receiver: "National Cement Corp", description: "0", amount: 2840.00 },
    { id: "7", type: "salary", date: "May 18, 2026", receiver: "Marcus Webb", description: "", amount: 1645.00 },
];

export const CATEGORIES = [
    { label: "Bulk Materials", value: "bulk" },
    { label: "Finishing Materials", value: "finishing" },
    { label: "Electrical Materials", value: "electrical" },
    { label: "Plumbing Materials", value: "plumbing" },
    { label: "Fitting Materials", value: "fittings" },
    { label: "Tools", value: "tools" },
    { label: "Others", value: "others" },
]

export const MEASUREMENTS = [
    { label: "Kilograms", value: "kg" },
    { label: "Pieces", value: "pc" },
    { label: "Bags", value: "bgs" },
    { label: "Mitres", value: "m" },
    { label: "Litres", value: "lt" },
]

type NotificationKey = (typeof notificationType.enumValues)[number]
export const NOTIFICATION_SETTINGS: ReadonlyArray<{
    key: NotificationKey
    title: string
    description: string
}> = [
    { key: "bookings", title: "New bookings", description: "When a bookings are created, updated, cancelled and when a guest checks in and checks out" },
    { key: "low-stock-alert", title: "Low stock alerts", description: "When inventory drops below reorder point" },
    { key: "rooms", title: "Rooms", description: "When rooms are created, updated and deleted" },
    { key: "staff", title: "Staff", description: "When staff members are added, updated or removed" },
    { key: "expenses", title: "Expenses", description: "When expenses are added, updated or deleted" },
    { key: "payment", title: "Payment", description: "When payments are added" },
    { key: "maintenance", title: "Maintenance", description: "When rooms are marked for maintenance and when resolved" },
]