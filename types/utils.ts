import {room} from "@/drizzle/schema/room-schema";
import {maintenanceLog} from "@/drizzle/schema/maintenance-log-schema";
import {booking} from "@/drizzle/schema/booking-schema";

export type Status = 'active' | 'on-leave'

export type SaleStatus = 'completed' | 'pending'

export type InventoryStatus = 'in-stock' | 'low-stock' | 'out-of-stock'

export type Countries = "TZ" | "UG" | "KE"

export type Measurements = "kg" | "pc" | "bgs" | "m" | "lt"

export type Categories = "bulk" | "finishing" | "electrical" | "plumbing" | "tools" | "fittings" | "others"

export type ExpenseType = "purchase" | "expense" | "salary"

export type Roles = "administrator" | "owner" | "member"

export type RoomStatus = "occupied" | "available" | "maintenance"

export type BookingStatus = "checked-in" | "reserved" | "checked-out" | "cancelled"

export type RoomType = "single" | "self-contained"

export type PaymentMethod = "cash" | "mobile" | "bank"

export type Notification = {
    id: string;
    type: string;
    message: string;
    time: string;
    read: boolean;
}

export type RevenueExpenseData = {
    id: string;
    month: string;
    revenue: number;
    expenses: number;
}

export type CategoryData = {
    id: string;
    name: string;
    value: number;
    color: string;
}

export type Inventory = {
    id: string;
    name: string;
    sku: string;
    category: Categories;
    buyingPrice: number;
    sellingPrice: number;
    units: number;
    supplier: string;
    status: InventoryStatus;
}

export type Supplier = {
    id: string;
    name: string;
    contact: string;
    email: string;
    phone: string;
    region: string;
    country: Countries;
    totalPurchased: number;
    status: Status;
    since: string;
}

export type SaleTransaction = {
    id: string;
    date: string;
    product: string;
    category: Categories;
    quantity: number;
    measurement: string;
    total: number;
    payment: string;
    status: SaleStatus;
}

export type ExpenseTransaction = {
    id: string;
    type: ExpenseType;
    date: string;
    receiver: string;
    description: string;
    amount: number;
}

export type InvoiceStatus = "Paid" | "Unpaid";

export interface InvoiceItem {
    name: string;
    sku?: string;
    qty: number;
    unitPrice: number;
}

export interface InvoiceBusiness {
    name: string;
    address: string;
    tin: string;
    email: string;
    bankName: string;
    bankAccount: string;
}

export interface Invoice {
    number: string;
    issueDate: string;
    dueDate: string;
    paymentTerms: string;
    status: InvoiceStatus;
    business: InvoiceBusiness;
    items: InvoiceItem[];
    taxRate: number;
    notes?: string;
}

export type Member = {
    id: string;
    organization: string;
    isUser: boolean;
    name: string;
    email?: string;
    phone: string;
    role: string;
    status: string;
    joined: string;
    lastActive: string;
    image?: string;
}

export type NotificationSetting = {
    id: string;
    title: string;
    description: string;
    isSwitched: boolean;
}

export type Room = typeof room.$inferSelect & {
    currentBooking:{ guestName: string; checkIn: Date | null; checkOut: Date | null } | null;
    currentMaintenance: (typeof maintenanceLog.$inferSelect & { loggedBy: string | null}) | null;
    upcomingReservations: { guestName: string; checkIn: Date | null; checkOut: Date | null }[];
}

export type Booking = typeof booking.$inferSelect & {
    roomNumber: string | null
}

export type Payment = {
    id: string;
    date: string;
    guest: string;
    amount: number;
    method: string;
}