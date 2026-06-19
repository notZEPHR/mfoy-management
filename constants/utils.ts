import {
    AlertTriangle,
    Calendar, CheckCircle,
    CreditCard, DollarSign,
    ShoppingCart, TrendingUp,
    Users, Wrench
} from "lucide-react";
import {
    CategoryData,
    Inventory,
    Notification,
    RevenueExpenseData,
    Supplier,
    SaleTransaction, ExpenseTransaction, Member, NotificationSetting, Room, Booking, Payment
} from "@/types/utils";
import React from "react";
import { organization } from "@/drizzle/schema"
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

export const ORGANIZATIONS: Organization[] = [
    { id: "org_1", name: "Pinnacle Hardware Co.", slug: "pinnacle-hardware-co", type: "hardware", createdAt: new Date("2026-06-08 22:38:34.713"), logo: null, metadata: null },
    { id: "org_2", name: "Verdant Lodge & Spa", slug: "verdant-lodge-&-spa", type: "lodge", createdAt: new Date("2026-06-08 22:38:34.713"), logo: null, metadata: null },
    { id: "org_3", name: "Summit Supply Depot", slug: "summit-supply-depot", type: "hardware", createdAt: new Date("2026-06-08 22:38:34.713"), logo: null, metadata: null },
    { id: "org_4", name: "The Amber Retreat", slug: "the-amber-retreat", type: "lodge", createdAt: new Date("2026-06-08 22:38:34.713"), logo: null, metadata: null },
];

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

export const INVENTORY_ITEMS: Inventory[] = [
    { id: "1", name: "Milwaukee M18 FUEL Drill Driver", sku: "MLW-2804-20", category: "tools", units: 42, buyingPrice: 189.99, sellingPrice: 300, supplier: "Milwaukee Tool Co.", status: "in-stock" },
    { id: "2", name: '3/4" Copper Pipe 10ft', sku: "CP-75-10FT", category: "plumbing", units: 8, buyingPrice: 12.50, sellingPrice: 300, supplier: "Western Pipe Supply", status: "low-stock" },
    { id: "3", name: "DeWalt 7-1/4\" Circular Saw", sku: "DW-DWE575SB", category: "tools", units: 15, buyingPrice: 329.00, sellingPrice: 300, supplier: "DeWalt Industrial", status: "in-stock" },
    { id: "4", name: "Portland Cement 94lb Bag", sku: "PC-94LB", category: "bulk", units: 3, buyingPrice: 18.99, sellingPrice: 300, supplier: "National Cement Corp", status: "low-stock" },
    { id: "5", name: "Hilti HX 6mm Anchors (100pk)", sku: "HLT-HX6-100", category: "fittings", units: 87, buyingPrice: 24.99, sellingPrice: 300, supplier: "Hilti Corporation", status: "in-stock" },
    { id: "6", name: "Schlage B60N Deadbolt Lock", sku: "SCH-B60N-619", category: "fittings", units: 0, buyingPrice: 54.99, sellingPrice: 300, supplier: "Allegion Security", status: "out-of-stock" },
    { id: "7", name: "Bosch 1/2\" Impact Driver Kit", sku: "BSH-25618-02", category: "tools", units: 28, buyingPrice: 249.00, sellingPrice: 300, supplier: "Bosch Power Tools", status: "in-stock" },
    { id: "8", name: "PVC Schedule 40 Elbow 1.5\"", sku: "PVC-40-90-15", category: "plumbing", units: 6, buyingPrice: 3.49, sellingPrice: 300, supplier: "Western Pipe Supply", status: "low-stock" },
    { id: "9", name: "Stanley FatMax Tape 25ft", sku: "STN-FM-25", category: "tools", units: 54, buyingPrice: 19.99, sellingPrice: 300, supplier: "Stanley Black & Decker", status: "in-stock" },
    { id: "10", name: "Quikrete 80lb Concrete Mix", sku: "QKR-80-CONC", category: "bulk", units: 22, buyingPrice: 8.49, sellingPrice: 300, supplier: "National Cement Corp", status: "in-stock" },
    { id: "11", name: "Fluke 117 Electrician's Multimeter", sku: "FLK-117-ELEC", category: "electrical", units: 19,buyingPrice: 159.99, sellingPrice: 300, supplier: "Fluke Corporation", status: "in-stock" },
    { id: "12", name: "Romex 12/2 NM-B Wire 250ft", sku: "RMX-122-250", category: "electrical", units: 11, buyingPrice: 89.50, sellingPrice: 300, supplier: "Southwire Industries", status: "low-stock" },
    { id: "13", name: "Honeywell T6 Pro Thermostat", sku: "HNW-TH6320U", category: "electrical", units: 34, buyingPrice: 79.00, sellingPrice: 300, supplier: "Honeywell Home", status: "in-stock" },
    { id: "14", name: "Concrete Anchor Sleeve 1/2\" (50pk)", sku: "CAS-50-12", category: "bulk", units: 4, buyingPrice: 22.99, sellingPrice: 300, supplier: "Simpson Strong-Tie", status: "low-stock" },
    { id: "15", name: "Panduit Cable Tie 11\" (100pk)", sku: "PAN-PLT2S-100", category: "fittings", units: 143, buyingPrice: 14.99, sellingPrice: 300, supplier: "Panduit Corp", status: "in-stock" },
    { id: "16", name: "Kwikset 980 Single Cylinder Deadbolt", sku: "KWK-980-15", category: "fittings", units: 0, buyingPrice: 62.99, sellingPrice: 300, supplier: "Spectrum Brands Hardware", status: "out-of-stock" },
    { id: "17", name: "Ridgid 18V Oscillating Multi-Tool", sku: "RDG-R86240B", category: "tools", units: 17, buyingPrice: 119.00, sellingPrice: 300, supplier: "Ridgid Tool Company", status: "in-stock" },
    { id: "18", name: "CPVC Coupling 3/4\" (10pk)", sku: "CPV-34-CPL-10", category: "plumbing", units: 9, buyingPrice: 6.99, sellingPrice: 300, supplier: "Charlotte Pipe Co.", status: "low-stock" },
    { id: "19", name: "Klein Tools 9-in-1 Screwdriver", sku: "KLN-32500", category: "tools", units: 61, buyingPrice: 24.99, sellingPrice: 300, supplier: "Klein Tools Inc.", status: "in-stock" },
    { id: "20", name: "Sakrete 60lb Sand Mix", sku: "SAK-60-SAND", category: "bulk", units: 38, buyingPrice: 7.99, sellingPrice: 300, supplier: "Bonsal American", status: "in-stock" },
];

export const SUPPLIERS: Supplier[] = [
    { id: "1", name: "Twiga cement Co Ltd", contact: "Robert Chen", email: "r.chen@milwaukee.com", phone: "0712345678", region: "Arusha", country: "TZ", totalPurchased: 284500, status: "active", since: "2022-01-01" },
    { id: "2", name: "Dangote Co Ltd", contact: "Janet Williams", email: "j.williams@westernpipe.com", phone: "0612345678", region: "Dar es salaam", country: "TZ", totalPurchased: 156800, status: "active", since: "2022-03-21" },
    { id: "3", name: "Huaxin Co Ltd", contact: "Michael Torres", email: "m.torres@dewalt.com", phone: "0787654321", region: "Dodoma", country: "TZ", totalPurchased: 312400, status: "active", since: "2021-02-16" },
    { id: "4", name: "Rhino Co Ltd", contact: "Lisa Anderson", email: "l.anderson@natcement.com", phone: "0687654321", region: "Dar es salaam", country: "TZ", totalPurchased: 98200, status: "active", since: "2023-06-19" },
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

export const WEEKLY_OCCUPANCY = [
    { day: "Mon", rate: 72 },
    { day: "Tue", rate: 65 },
    { day: "Wed", rate: 81 },
    { day: "Thu", rate: 88 },
    { day: "Fri", rate: 96 },
    { day: "Sat", rate: 98 },
    { day: "Sun", rate: 89 },
];

export const BOOKINGS: Booking[] = [
    { id: "1", guest: "James Worthington", phone: "0712345678", from: "morogoro", to: "chamwino", room: "Room 101", checkIn: "2026-05-20", checkOut: "2026-05-25", nights: 5, amount: 2250, status: "active", method: "cash" },
    { id: "2", guest: "Amelia Rosewood", phone: "0712345678", from: "morogoro", to: "chamwino", room: "Room 201", checkIn: "2026-05-22", checkOut: "2026-05-28", nights: 6, amount: 3480, status: "active", method: "bank" },
    { id: "3", guest: "Marcus Chen", phone: "0712345678", from: "morogoro", to: "chamwino", room: "Room 102", checkIn: "2026-05-26", checkOut: "2026-05-29", nights: 3, amount: 660, status: "upcoming" , method: "cash" },
    { id: "4", guest: "Victor Harrington", phone: "0712345678", from: "morogoro", to: "chamwino", room: "Room 301", checkIn: "2026-05-19", checkOut: "2026-05-26", nights: 7, amount: 6650, status: "active", method: "cash" },
    { id: "5", guest: "Sophia Laurent", phone: "0712345678", from: "morogoro", to: "chamwino", room: "Room 302", checkIn: "2026-05-28", checkOut: "2026-06-02", nights: 5, amount: 2600, status: "upcoming" , method: "mobile" },
    { id: "6", guest: "William Ashby", phone: "0712345678", from: "morogoro", to: "chamwino", room: "Room 202", checkIn: "2026-05-15", checkOut: "2026-05-18", nights: 3, amount: 840, status: "checked-out", method: "cash" },
];

export const activityIcons: Record<string, React.ElementType> = {
    booking: Calendar, payment: CreditCard, alert: AlertTriangle,
    checkout: CheckCircle, staff: Users, maintenance: Wrench,
};
export const activityColors: Record<string, string> = {
    booking: "bg-[#214079]/15 text-[#214079]",
    payment: "bg-emerald-500/10 text-emerald-500",
    alert: "bg-red-500/10 text-red-500",
    checkout: "bg-blue-500/10 text-blue-500",
    staff: "bg-purple-500/10 text-purple-400",
    maintenance: "bg-amber-500/10 text-amber-500",
};

export const getStats = (orgType: string) => {
    if (orgType === "hardware") {
        return (
            [
                { title: "Monthly Revenue", value: "1098540", change: 12.4, changeLabel: "vs last month", icon: DollarSign, accent: false, type: "currency" },
                { title: "Monthly Expenses", value: "931284", change: 8.2, changeLabel: "vs last month", icon: ShoppingCart, accent: false, type: "currency" },
                { title: "Net Profit", value: "233450", change: 2.0, changeLabel: "vs last month", icon: DollarSign, accent: false, type: "currency" },
                { title: "Low Stock Items", value: "7", change: -14.3, changeLabel: "vs last week", icon: AlertTriangle, accent: false, type: "number" },
            ]
        )
    } else if (orgType === "lodge") {
        return (
            [
                { title: "Monthly Revenue", value: "28472000", change: 18.6, changeLabel: "vs last month", icon: DollarSign, accent: false, type: "currency" },
                { title: "Occupancy Rate", value: "87%", change: 5.2, changeLabel: "vs last month", icon: TrendingUp, accent: false, type: "percentage" },
                { title: "Total Bookings", value: "142", change: 11.8, changeLabel: "vs last month", icon: Calendar, accent: false, type: "number" },
                { title: "Active Guests", value: "38", change: 3.1, changeLabel: "vs yesterday", icon: Users, accent: false, type: "number" },
            ]
        )
    }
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

export const HARDWARE_EXPENSES_TRANSACTION: ExpenseTransaction[] = [
    { id: "1", type: "purchase", date: "May 28, 2026", receiver: "Milwaukee Tool Co.", description: "5", amount: 6840.00 },
    { id: "2", type: "expense", date: "May 27, 2026", receiver: "Western Pipe Supply", description: "4", amount: 3250.50 },
    { id: "3", type: "salary", date: "May 25, 2026", receiver: "Sarah Mitchell", description: "", amount: 4920.00 },
    { id: "4", type: "purchase", date: "May 24, 2026", receiver: "Hilti Corporation", description: "2", amount: 8450.75 },
    { id: "5", type: "expense", date: "May 22, 2026", receiver: "Bosch Power Tools", description: "2", amount: 5680.00 },
    { id: "6", type: "expense", date: "May 20, 2026", receiver: "National Cement Corp", description: "0", amount: 2840.00 },
    { id: "7", type: "salary", date: "May 18, 2026", receiver: "Marcus Webb", description: "", amount: 1645.00 },
];

export const LODGE_EXPENSES_TRANSACTION: ExpenseTransaction[] = [
    { id: "1", type: "purchase", date: "May 28, 2026", receiver: "Milwaukee Tool Co.", description: "5", amount: 6840.00 },
    { id: "2", type: "expense", date: "May 27, 2026", receiver: "TRA", description: "4", amount: 3250.50 },
    { id: "3", type: "purchase", date: "May 25, 2026", receiver: "DeWalt Industrial", description: "", amount: 4920.00 },
    { id: "4", type: "salary", date: "May 24, 2026", receiver: "Sarah Mitchell", description: "2", amount: 8450.75 },
    { id: "5", type: "salary", date: "May 22, 2026", receiver: "David Okafor", description: "2", amount: 5680.00 },
    { id: "6", type: "salary", date: "May 20, 2026", receiver: "Elena Petrov", description: "0", amount: 2840.00 },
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
    { id: "1", name: "Kilograms" },
    { id: "2", name: "Pieces" },
    { id: "3", name: "Bags" },
    { id: "4", name: "Mitres" },
    { id: "5", name: "Litres" },
]

export const TEAM_MEMBERS: Member[] = [
    { id: "1", organization: "Name of organization", isUser: true, name: "Sarah Mitchell", email: "s.mitchell@archispace.com", phone: "0712345678", role: "owner", status: "active", joined: "Jan 2022", lastActive: "2 min ago" },
    { id: "2", organization: "Name of organization", isUser: false, name: "David Okafor", email: "d.okafor@archispace.com", phone: "0712345678", role: "administrator", status: "active", joined: "Mar 2023", lastActive: "5 min ago", image: "/images/aisha-mwenda.png" },
    { id: "3", organization: "Name of organization", isUser: false, name: "Elena Petrov", email: "e.petrov@archispace.com", phone: "0712345678", role: "administrator", status: "active", joined: "Jun 2023", lastActive: "1 hr ago", image: "/images/aisha-mwenda.png" },
    { id: "4", organization: "Name of organization", isUser: false, name: "Marcus Webb", email: "m.webb@archispace.com", phone: "0712345678", role: "member", status: "active", joined: "Aug 2023", lastActive: "3 hr ago", image: "/images/aisha-mwenda.png" },
    { id: "5", organization: "Name of organization", isUser: false, name: "Priya Sharma", email: "p.sharma@archispace.com", phone: "0712345678", role: "member", status: "active", joined: "Feb 2024", lastActive: "Yesterday", image: "/images/aisha-mwenda.png" },
    { id: "6", organization: "Name of organization", isUser: false, name: "Tom Nguyen", email: "t.nguyen@archispace.com", phone: "0712345678", role: "member", status: "pending", joined: "May 2026", lastActive: "Never", image: "/images/aisha-mwenda.png" },
];

export const NOTIFICATION_SETTINGS: NotificationSetting[] = [
    { id: "1", title: "New bookings", description: "When a reservation is confirmed", isSwitched: true },
    { id: "2", title: "Low stock alerts", description: "When inventory drops below reorder point", isSwitched: true },
]

export const ROOMS: Room[] = [
    { id: "111", organizationId: "1", number: "101", type: "self-contained", price: 450, status: "occupied", guest: "James Worthington", checkIn: "May 20", checkOut: "May 25" },
    { id: "112", organizationId: "1", number: "102", type: "single", price: 220, status: "available" },
    { id: "113", organizationId: "1", number: "201", type: "self-contained", price: 580, status: "occupied", guest: "Amelia Rosewood", checkIn: "May 22", checkOut: "May 28" },
    { id: "114", organizationId: "1", number: "202", type: "single", price: 280, status: "maintenance" },
    { id: "115", organizationId: "1", number: "301", type: "self-contained", price: 950, status: "occupied", guest: "Victor Harrington", checkIn: "May 19", checkOut: "May 26" },
    { id: "116", organizationId: "1", number: "302", type: "self-contained", price: 520, status: "available" },
    { id: "117", organizationId: "1", number: "401", type: "self-contained", price: 1400, status: "occupied", guest: "Catherine Blackwell", checkIn: "May 21", checkOut: "May 30" },
    { id: "118", organizationId: "1", number: "402", type: "single", price: 380, status: "available" },
];

export const PAYMENTS_DATA: Payment[] = [
    { id: "1", date: "2026-06-01", guest: "James Worthington", amount: 2250.00, method: "cash" },
    { id: "2", date: "2026-06-01", guest: "Amelia Rosewood", amount: 3480.00, method: "cash" },
    { id: "3", date: "2026-05-31", guest: "Victor Harrington", amount: 6650.00, method: "bank" },
    { id: "4", date: "2026-05-30", guest: "Catherine Blackwell", amount: 450.00, method: "mobile" },
    { id: "5", date: "2026-05-28", guest: "Marcus Chen", amount: 660.00, method: "cash" },
    { id: "6", date: "2026-05-25", guest: "William Ashby", amount: 840.00, method: "cash" },
    { id: "7", date: "2026-05-22", guest: "Sophia Laurent", amount: 2600.00, method: "bank" },
    { id: "8", date: "2026-05-20", guest: "James Worthington", amount: 180.00, method: "mobile" },
];