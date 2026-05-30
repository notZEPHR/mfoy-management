import {
    AlertTriangle,
    Calendar, CheckCircle,
    CreditCard, DollarSign,
    ShoppingCart, TrendingUp,

    Users, Wrench
} from "lucide-react";
import {Organization} from "@/types/utils";
import React from "react";

export const VIEW_META: Record<string, string> = {
    dashboard: "Dashboard",
    inventory: "Inventory",
    suppliers: "Suppliers",
    sales: "Sales",
    purchases: "Purchases",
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

export const ACTIVITY_FEED = [
    { id: 1, type: "booking", message: "New booking BK-8820 confirmed for Amelia Rosewood", time: "2 min ago", read: false },
    { id: 2, type: "payment", message: "Payment of $2,250 received from James Worthington", time: "18 min ago", read: true },
    { id: 3, type: "alert", message: "Low stock alert: 3/4\" Copper Pipe below reorder point", time: "1 hr ago", read: true },
    { id: 4, type: "checkout", message: "William Ashby checked out from Forest View Double 202", time: "3 hr ago", read: false },
    { id: 5, type: "staff", message: "Tom Nguyen updated shift schedule for next week", time: "5 hr ago", read: true },
    { id: 6, type: "maintenance", message: "Room 202 marked for maintenance by Marcus Webb", time: "Yesterday", read: false },
];

export const REVENUE_DATA = [
    { month: "Jan", revenue: 42800, expenses: 28400, profit: 14400 },
    { month: "Feb", revenue: 38200, expenses: 25100, profit: 13100 },
    { month: "Mar", revenue: 54600, expenses: 31200, profit: 23400 },
    { month: "Apr", revenue: 47900, expenses: 29800, profit: 18100 },
    { month: "May", revenue: 63400, expenses: 38600, profit: 24800 },
    { month: "Jun", revenue: 71200, expenses: 42300, profit: 28900 },
    { month: "Jul", revenue: 68800, expenses: 40100, profit: 28700 },
    { month: "Aug", revenue: 79400, expenses: 44700, profit: 34700 },
    { month: "Sep", revenue: 84200, expenses: 47800, profit: 36400 },
    { month: "Oct", revenue: 91600, expenses: 51200, profit: 40400 },
    { month: "Nov", revenue: 87300, expenses: 48900, profit: 38400 },
    { month: "Dec", revenue: 98500, expenses: 55300, profit: 43200 },
];

export const SALES_CATEGORY_DATA = [
    { name: "Power Tools", value: 38, color: "#C4A84C" },
    { name: "Plumbing", value: 22, color: "#5C7A58" },
    { name: "Fasteners", value: 18, color: "#C4A882" },
    { name: "Masonry", value: 12, color: "#8B6B3D" },
    { name: "Hardware", value: 10, color: "#7A9476" },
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

export const INVENTORY_ITEMS = [
    { id: 1, name: "Milwaukee M18 FUEL Drill Driver", sku: "MLW-2804-20", category: "Power Tools", stock: 42, reorder: 10, price: 189.99, supplier: "Milwaukee Tool Co.", status: "in-stock" },
    { id: 2, name: '3/4" Copper Pipe 10ft', sku: "CP-75-10FT", category: "Plumbing", stock: 8, reorder: 20, price: 12.50, supplier: "Western Pipe Supply", status: "low-stock" },
    { id: 3, name: "DeWalt 7-1/4\" Circular Saw", sku: "DW-DWE575SB", category: "Power Tools", stock: 15, reorder: 5, price: 329.00, supplier: "DeWalt Industrial", status: "in-stock" },
    { id: 4, name: "Portland Cement 94lb Bag", sku: "PC-94LB", category: "Masonry", stock: 3, reorder: 15, price: 18.99, supplier: "National Cement Corp", status: "low-stock" },
    { id: 5, name: "Hilti HX 6mm Anchors (100pk)", sku: "HLT-HX6-100", category: "Fasteners", stock: 87, reorder: 25, price: 24.99, supplier: "Hilti Corporation", status: "in-stock" },
    { id: 6, name: "Schlage B60N Deadbolt Lock", sku: "SCH-B60N-619", category: "Hardware", stock: 0, reorder: 10, price: 54.99, supplier: "Allegion Security", status: "out-of-stock" },
    { id: 7, name: "Bosch 1/2\" Impact Driver Kit", sku: "BSH-25618-02", category: "Power Tools", stock: 28, reorder: 8, price: 249.00, supplier: "Bosch Power Tools", status: "in-stock" },
    { id: 8, name: "PVC Schedule 40 Elbow 1.5\"", sku: "PVC-40-90-15", category: "Plumbing", stock: 6, reorder: 30, price: 3.49, supplier: "Western Pipe Supply", status: "low-stock" },
    { id: 9, name: "Stanley FatMax Tape 25ft", sku: "STN-FM-25", category: "Hand Tools", stock: 54, reorder: 15, price: 19.99, supplier: "Stanley Black & Decker", status: "in-stock" },
    { id: 10, name: "Quikrete 80lb Concrete Mix", sku: "QKR-80-CONC", category: "Masonry", stock: 22, reorder: 20, price: 8.49, supplier: "National Cement Corp", status: "in-stock" },
    { id: 11, name: "Fluke 117 Electrician's Multimeter", sku: "FLK-117-ELEC", category: "Electrical", stock: 19, reorder: 5, price: 159.99, supplier: "Fluke Corporation", status: "in-stock" },
    { id: 12, name: "Romex 12/2 NM-B Wire 250ft", sku: "RMX-122-250", category: "Electrical", stock: 11, reorder: 15, price: 89.50, supplier: "Southwire Industries", status: "low-stock" },
    { id: 13, name: "Honeywell T6 Pro Thermostat", sku: "HNW-TH6320U", category: "HVAC", stock: 34, reorder: 8, price: 79.00, supplier: "Honeywell Home", status: "in-stock" },
    { id: 14, name: "Concrete Anchor Sleeve 1/2\" (50pk)", sku: "CAS-50-12", category: "Masonry", stock: 4, reorder: 20, price: 22.99, supplier: "Simpson Strong-Tie", status: "low-stock" },
    { id: 15, name: "Panduit Cable Tie 11\" (100pk)", sku: "PAN-PLT2S-100", category: "Fasteners", stock: 143, reorder: 30, price: 14.99, supplier: "Panduit Corp", status: "in-stock" },
    { id: 16, name: "Kwikset 980 Single Cylinder Deadbolt", sku: "KWK-980-15", category: "Hardware", stock: 0, reorder: 8, price: 62.99, supplier: "Spectrum Brands Hardware", status: "out-of-stock" },
    { id: 17, name: "Ridgid 18V Oscillating Multi-Tool", sku: "RDG-R86240B", category: "Power Tools", stock: 17, reorder: 6, price: 119.00, supplier: "Ridgid Tool Company", status: "in-stock" },
    { id: 18, name: "CPVC Coupling 3/4\" (10pk)", sku: "CPV-34-CPL-10", category: "Plumbing", stock: 9, reorder: 25, price: 6.99, supplier: "Charlotte Pipe Co.", status: "low-stock" },
    { id: 19, name: "Klein Tools 9-in-1 Screwdriver", sku: "KLN-32500", category: "Hand Tools", stock: 61, reorder: 12, price: 24.99, supplier: "Klein Tools Inc.", status: "in-stock" },
    { id: 20, name: "Sakrete 60lb Sand Mix", sku: "SAK-60-SAND", category: "Masonry", stock: 38, reorder: 20, price: 7.99, supplier: "Bonsal American", status: "in-stock" },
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
                { title: "Monthly Revenue", value: "TZS 1,098,540", change: 12.4, changeLabel: "vs last month", icon: DollarSign, accent: false },
                { title: "Monthly Expenses", value: "TZS 931,284", change: 8.2, changeLabel: "vs last month", icon: ShoppingCart, accent: false },
                { title: "Net Profit", value: "TZS 233,450", change: 2.0, changeLabel: "vs last month", icon: DollarSign, accent: false },
                { title: "Low Stock Items", value: "7", change: -14.3, changeLabel: "vs last week", icon: AlertTriangle, accent: false },
            ]
        )
    } else if (orgType === "lodge") {
        return (
            [
                { title: "Monthly Revenue", value: "$284,720", change: 18.6, changeLabel: "vs last month", icon: DollarSign, accent: false },
                { title: "Occupancy Rate", value: "87%", change: 5.2, changeLabel: "vs last month", icon: TrendingUp, accent: false },
                { title: "Total Bookings", value: "142", change: 11.8, changeLabel: "vs last month", icon: Calendar, accent: false },
                { title: "Active Guests", value: "38", change: 3.1, changeLabel: "vs yesterday", icon: Users, accent: false },
            ]
        )
    }
}