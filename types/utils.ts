import {room} from "@/drizzle/schema/room-schema";
import {maintenanceLog} from "@/drizzle/schema/maintenance-log-schema";
import {booking} from "@/drizzle/schema/booking-schema";
import {payment} from "@/drizzle/schema/payment-schema";
import {expense} from "@/drizzle/schema/expense-schema";
import {staff} from "@/drizzle/schema/staff-schema";
import {supplier} from "@/drizzle/schema/supplier-schema";
import {inventoryItem} from "@/drizzle/schema/inventory-item-schema";
import {sale} from "@/drizzle/schema/sale-schema";
import { Route } from "next";
import {lodgeItem} from "@/drizzle/schema/lodge-item-schema";

export type OrgType = 'hardware' | 'lodge'

export type Status = 'active' | 'on-leave'

export type SupplierStatus = 'active' | 'inactive'

export type SaleStatus = 'completed' | 'pending'

export type InventoryStatus = 'in-stock' | 'low-stock' | 'out-of-stock'

export type Countries = "TZ" | "UG" | "KE"

export type Measurements = "kg" | "pc" | "bgs" | "m" | "lt"

export type Categories = "bulk" | "finishing" | "electrical" | "plumbing" | "tools" | "fittings" | "others"

export type ExpenseType = "purchase" | "expense" | "salary"

export type Roles = "admin" | "owner" | "member"

export type RoomStatus = "occupied" | "available" | "maintenance"

export type BookingStatus = "checked-in" | "reserved" | "checked-out" | "cancelled" | "no-show"

export type RoomType = "single" | "self-contained"

export type PaymentMethod = "cash" | "mobile" | "bank"

export type Notification = {
    id: string;
    type: string;
    message: string;
    href: Route | string | null;
    time: string | Date;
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

export type Inventory = typeof inventoryItem.$inferSelect & {
    supplierName: string | null
}

export type Supplier = typeof supplier.$inferSelect & {
    totalPurchased?: number | null;
};

export type Sale = typeof sale.$inferSelect & {
    productName: string | null;
}

/**
 * Outcome of a sale mutation. Expected failures are returned rather than thrown:
 * a throw crosses the Server Function boundary, where React replaces the message
 * with a generic string in production builds, so the reason never reaches the user.
 */
export type SaleResult =
    | { ok: true }
    | { ok: false; reason: "insufficient-stock"; productName: string; available: number }
    | { ok: false; reason: "product-not-found" }

export type Expense = typeof expense.$inferSelect & {
    supplierName: string | null;
    employeeName: string | null;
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

export type Staff = typeof staff.$inferSelect & {
    invitationStatus?: string | null
}

export type NotificationSettings = "staff" | "maintenance" | "payment" | "rooms" | "expenses" | "bookings" | "low-stock-alert" | "suppliers" | "inventory" | "sales" | "items" | "invitation"

export type Room = typeof room.$inferSelect & {
    currentBooking:{ guestName: string; checkIn: Date | null; checkOut: Date | null } | null;
    currentMaintenance: (typeof maintenanceLog.$inferSelect & { loggedBy: string | null}) | null;
    upcomingReservations: { guestName: string; checkIn: Date | null; checkOut: Date | null }[];
}

export type Booking = typeof booking.$inferSelect & {
    roomNumber: string | null
    handledByName: string | null
}

export type LodgeItem = typeof lodgeItem.$inferSelect & {
    isLowStock: boolean,
    isDueSoon: boolean,
    nextDueAt: Date | null,
}

export type Payment = typeof payment.$inferSelect & {
    handledByName: string | null
}

export type Polarity = "higher-is-good" | "higher-is-bad"

export type Change = {
    pct: number | null;
    direction: "up" | "down" | "flat";
    sentiment: "good" | "bad" | "neutral";
    note?: string;
}