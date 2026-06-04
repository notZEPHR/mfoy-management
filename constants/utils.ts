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
    Organization,
    RevenueExpenseData,
    Supplier,
    SaleTransaction, ExpenseTransaction, Member, NotificationSetting
} from "@/types/utils";
import React from "react";

export const VIEW_META: Record<string, string> = {
    dashboard: "Dashboard",
    inventory: "Inventory",
    suppliers: "Suppliers",
    sales: "Sales",
    expenses: "Expenses",
    invoices: "Invoices",
    rooms: "Room Management",
    bookings: "Bookings",
    guests: "Guests",
    payments: "Payments",
    staff: "Staff",
    reports: "Reports",
    team: "Team Members",
    roles: "Roles & Permissions",
    audit: "Audit Log",
    settings: "Settings",
    profile: "Profile",
};

export const ORGANIZATIONS: Organization[] = [
    { id: "org_1", name: "Pinnacle Hardware Co.", type: "hardware", plan: "Enterprise", avatar: "PH" },
    { id: "org_2", name: "Verdant Lodge & Spa", type: "lodge", plan: "Professional", avatar: "VL" },
    { id: "org_3", name: "Summit Supply Depot", type: "hardware", plan: "Growth", avatar: "SS" },
    { id: "org_4", name: "The Amber Retreat", type: "lodge", plan: "Professional", avatar: "AR" },
];

export const NOTIFICATIONS: Notification[] = [
    { id: "1", type: "booking", message: "New booking BK-8820 confirmed for Amelia Rosewood", time: "2 min ago", read: false },
    { id: "2", type: "payment", message: "Payment of $2,250 received from James Worthington", time: "18 min ago", read: true },
    { id: "3", type: "alert", message: "Low stock alert: 3/4\" Copper Pipe below reorder point", time: "1 hr ago", read: true },
    { id: "4", type: "checkout", message: "William Ashby checked out from Forest View Double 202", time: "3 hr ago", read: false },
    { id: "5", type: "staff", message: "Tom Nguyen updated shift schedule for next week", time: "5 hr ago", read: true },
    { id: "6", type: "maintenance", message: "Room 202 marked for maintenance by Marcus Webb", time: "Yesterday", read: false },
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
    { id: "1", name: "Milwaukee M18 FUEL Drill Driver", sku: "MLW-2804-20", category: "tools", stock: 42, price: 189.99, supplier: "Milwaukee Tool Co.", status: "in-stock" },
    { id: "2", name: '3/4" Copper Pipe 10ft', sku: "CP-75-10FT", category: "plumbing", stock: 8, price: 12.50, supplier: "Western Pipe Supply", status: "low-stock" },
    { id: "3", name: "DeWalt 7-1/4\" Circular Saw", sku: "DW-DWE575SB", category: "tools", stock: 15, price: 329.00, supplier: "DeWalt Industrial", status: "in-stock" },
    { id: "4", name: "Portland Cement 94lb Bag", sku: "PC-94LB", category: "bulk", stock: 3, price: 18.99, supplier: "National Cement Corp", status: "low-stock" },
    { id: "5", name: "Hilti HX 6mm Anchors (100pk)", sku: "HLT-HX6-100", category: "fittings", stock: 87, price: 24.99, supplier: "Hilti Corporation", status: "in-stock" },
    { id: "6", name: "Schlage B60N Deadbolt Lock", sku: "SCH-B60N-619", category: "fittings", stock: 0, price: 54.99, supplier: "Allegion Security", status: "out-of-stock" },
    { id: "7", name: "Bosch 1/2\" Impact Driver Kit", sku: "BSH-25618-02", category: "tools", stock: 28, price: 249.00, supplier: "Bosch Power Tools", status: "in-stock" },
    { id: "8", name: "PVC Schedule 40 Elbow 1.5\"", sku: "PVC-40-90-15", category: "plumbing", stock: 6, price: 3.49, supplier: "Western Pipe Supply", status: "low-stock" },
    { id: "9", name: "Stanley FatMax Tape 25ft", sku: "STN-FM-25", category: "tools", stock: 54, price: 19.99, supplier: "Stanley Black & Decker", status: "in-stock" },
    { id: "10", name: "Quikrete 80lb Concrete Mix", sku: "QKR-80-CONC", category: "bulk", stock: 22, price: 8.49, supplier: "National Cement Corp", status: "in-stock" },
    { id: "11", name: "Fluke 117 Electrician's Multimeter", sku: "FLK-117-ELEC", category: "electrical", stock: 19,price: 159.99, supplier: "Fluke Corporation", status: "in-stock" },
    { id: "12", name: "Romex 12/2 NM-B Wire 250ft", sku: "RMX-122-250", category: "electrical", stock: 11, price: 89.50, supplier: "Southwire Industries", status: "low-stock" },
    { id: "13", name: "Honeywell T6 Pro Thermostat", sku: "HNW-TH6320U", category: "electrical", stock: 34, price: 79.00, supplier: "Honeywell Home", status: "in-stock" },
    { id: "14", name: "Concrete Anchor Sleeve 1/2\" (50pk)", sku: "CAS-50-12", category: "bulk", stock: 4, price: 22.99, supplier: "Simpson Strong-Tie", status: "low-stock" },
    { id: "15", name: "Panduit Cable Tie 11\" (100pk)", sku: "PAN-PLT2S-100", category: "fittings", stock: 143, price: 14.99, supplier: "Panduit Corp", status: "in-stock" },
    { id: "16", name: "Kwikset 980 Single Cylinder Deadbolt", sku: "KWK-980-15", category: "fittings", stock: 0, price: 62.99, supplier: "Spectrum Brands Hardware", status: "out-of-stock" },
    { id: "17", name: "Ridgid 18V Oscillating Multi-Tool", sku: "RDG-R86240B", category: "tools", stock: 17, price: 119.00, supplier: "Ridgid Tool Company", status: "in-stock" },
    { id: "18", name: "CPVC Coupling 3/4\" (10pk)", sku: "CPV-34-CPL-10", category: "plumbing", stock: 9, price: 6.99, supplier: "Charlotte Pipe Co.", status: "low-stock" },
    { id: "19", name: "Klein Tools 9-in-1 Screwdriver", sku: "KLN-32500", category: "tools", stock: 61, price: 24.99, supplier: "Klein Tools Inc.", status: "in-stock" },
    { id: "20", name: "Sakrete 60lb Sand Mix", sku: "SAK-60-SAND", category: "bulk", stock: 38, price: 7.99, supplier: "Bonsal American", status: "in-stock" },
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

export const BOOKINGS = [
    { id: 1, ref: "BK-8821", guest: "James Worthington", room: "Garden Deluxe Suite 101", checkIn: "May 20, 2026", checkOut: "May 25, 2026", nights: 5, amount: 2250, status: "active", paid: true },
    { id: 2, ref: "BK-8820", guest: "Amelia Rosewood", room: "Panorama King Suite 201", checkIn: "May 22, 2026", checkOut: "May 28, 2026", nights: 6, amount: 3480, status: "active", paid: true },
    { id: 3, ref: "BK-8819", guest: "Marcus Chen", room: "Lakeside Standard 102", checkIn: "May 26, 2026", checkOut: "May 29, 2026", nights: 3, amount: 660, status: "upcoming", paid: false },
    { id: 4, ref: "BK-8818", guest: "Victor Harrington", room: "Presidential Suite 301", checkIn: "May 19, 2026", checkOut: "May 26, 2026", nights: 7, amount: 6650, status: "active", paid: true },
    { id: 5, ref: "BK-8817", guest: "Sophia Laurent", room: "Terrace Suite 302", checkIn: "May 28, 2026", checkOut: "Jun 2, 2026", nights: 5, amount: 2600, status: "upcoming", paid: false },
    { id: 6, ref: "BK-8816", guest: "William Ashby", room: "Forest View Double 202", checkIn: "May 15, 2026", checkOut: "May 18, 2026", nights: 3, amount: 840, status: "checked-out", paid: true },
];

export const activityIcons: Record<string, React.ElementType> = {
    booking: Calendar, payment: CreditCard, alert: AlertTriangle,
    checkout: CheckCircle, staff: Users, maintenance: Wrench,
};
export const activityColors: Record<string, string> = {
    booking: "bg-[#C4A84C]/15 text-[#C4A84C]",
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
                { title: "Monthly Revenue", value: "$284,720", change: 18.6, changeLabel: "vs last month", icon: DollarSign, accent: false, type: "currency" },
                { title: "Occupancy Rate", value: "87%", change: 5.2, changeLabel: "vs last month", icon: TrendingUp, accent: false, type: "percentage" },
                { title: "Total Bookings", value: "142", change: 11.8, changeLabel: "vs last month", icon: Calendar, accent: false, type: "number" },
                { title: "Active Guests", value: "38", change: 3.1, changeLabel: "vs yesterday", icon: Users, accent: false, type: "number" },
            ]
        )
    }
}

export const SALES_TRANSACTIONS: SaleTransaction[] = [
    { id: "1", ref: "SL-2026-1284", date: "2026-06-01", product: "Dangote Cement", category: "bulk", quantity: 100, measurement: "bgs", total: 2200000, payment: "card", status: "completed" },
    { id: "2", ref: "SL-2026-1283", date: "2026-06-01", product: "Gutters", category: "plumbing", quantity: 10, measurement: "m", total: 84799, payment: "cash", status: "completed" },
    { id: "3", ref: "SL-2026-1282", date: "2026-05-31", product: "Rhino Wall Putty", category: "bulk", quantity: 12, measurement: "bgs", total: 45675, payment: "invoice", status: "pending" },
    { id: "4", ref: "SL-2026-1281", date: "2026-05-31", product: "Huaxin Cement", category: "bulk", quantity: 5, measurement: "bgs", total: 162500, payment: "card", status: "completed" },
    { id: "5", ref: "SL-2026-1280", date: "2026-05-31", product: "Y16 Kamal Steel Bars", category: "bulk", quantity: 2, measurement: "pc", total: 508998, payment: "cash", status: "completed" },
    { id: "6", ref: "SL-2026-1279", date: "2026-05-30", product: "3mm Steel nails", category: "others", quantity: 18, measurement: "kg", total: 15645, payment: "invoice", status: "completed" },
    { id: "7", ref: "SL-2026-1278", date: "2026-05-30", product: "DPM Fabric", category: "others", quantity: 6, measurement: "m", total: 92450, payment: "card", status: "pending" },
    { id: "8", ref: "SL-2026-1277", date: "2026-05-30", product: "Manilla Rope", category: "others", quantity: 9, measurement: "m", total: 28575, payment: "invoice", status: "completed" },
];

export const EXPENSES_TRANSACTION: ExpenseTransaction[] = [
    { id: "1", ref: "PO-8842", type: "purchase", date: "May 28, 2026", receiver: "Milwaukee Tool Co.", description: "5", amount: 6840.00 },
    { id: "2", ref: "PO-8841", type: "expense", date: "May 27, 2026", receiver: "Western Pipe Supply", description: "4", amount: 3250.50 },
    { id: "3", ref: "PO-8840", type: "purchase", date: "May 25, 2026", receiver: "DeWalt Industrial", description: "", amount: 4920.00 },
    { id: "4", ref: "PO-8839", type: "purchase", date: "May 24, 2026", receiver: "Hilti Corporation", description: "2", amount: 8450.75 },
    { id: "5", ref: "PO-8838", type: "expense", date: "May 22, 2026", receiver: "Bosch Power Tools", description: "2", amount: 5680.00 },
    { id: "6", ref: "PO-8837", type: "expense", date: "May 20, 2026", receiver: "National Cement Corp", description: "0", amount: 2840.00 },
    { id: "7", ref: "PO-8836", type: "purchase", date: "May 18, 2026", receiver: "Allegion Security", description: "", amount: 1645.00 },
];

export const CATEGORIES = [
    { id: 1, name: "Bulk Materials" },
    { id: 2, name: "Finishing Materials" },
    { id: 3, name: "Electrical Materials" },
    { id: 4, name: "Plumbing Materials" },
    { id: 5, name: "Plumbing Materials" },
    { id: 6, name: "Plumbing Materials" },
    { id: 7, name: "Tools" },
]

export const MEASUREMENTS = [
    { id: "1", name: "Kilograms" },
    { id: "2", name: "Pieces" },
    { id: "3", name: "Bags" },
    { id: "4", name: "Mitres" },
    { id: "5", name: "Litres" },
]

export const TEAM_MEMBERS: Member[] = [
    { id: "1", name: "Sarah Mitchell", email: "s.mitchell@nexus.com", role: "administrator", status: "active", joined: "Jan 2022", lastActive: "2 min ago" },
    { id: "2", name: "David Okafor", email: "d.okafor@nexus.com", role: "manager", status: "active", joined: "Mar 2023", lastActive: "5 min ago", image: "/images/aisha-mwenda.png" },
    { id: "3", name: "Elena Petrov", email: "e.petrov@nexus.com", role: "manager", status: "active", joined: "Jun 2023", lastActive: "1 hr ago", image: "/images/aisha-mwenda.png" },
    { id: "4", name: "Marcus Webb", email: "m.webb@nexus.com", role: "manager", status: "active", joined: "Aug 2023", lastActive: "3 hr ago", image: "/images/aisha-mwenda.png" },
    { id: "5", name: "Priya Sharma", email: "p.sharma@nexus.com", role: "member", status: "active", joined: "Feb 2024", lastActive: "Yesterday", image: "/images/aisha-mwenda.png" },
    { id: "6", name: "Tom Nguyen", email: "t.nguyen@nexus.com", role: "member", status: "pending", joined: "May 2026", lastActive: "Never", image: "/images/aisha-mwenda.png" },
];

export const NOTIFICATION_SETTINGS: NotificationSetting[] = [
    { id: "1", title: "New bookings", description: "When a reservation is confirmed", isSwitched: true },
    { id: "2", title: "Low stock alerts", description: "When inventory drops below reorder point", isSwitched: true },
]

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]