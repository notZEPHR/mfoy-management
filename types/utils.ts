type OrgType = 'hardware' | 'lodge'

export type Status = 'active' | 'inactive'

export type SaleStatus = 'completed' | 'pending'

export type InventoryStatus = 'in-stock' | 'low-stock' | 'out-of-stock'

export type Countries = "TZ" | "UG" | "KE"

export type Measurements = "kg" | "pc" | "bgs" | "m" | "lt"

export type Categories = "bulk" | "finishing" | "electrical" | "plumbing" | "tools" | "fittings" | "others"

export type ExpenseType = "purchase" | "expense"

export type Roles = "administrator" | "manager" | "member"

export type Organization = {
    id: string;
    name: string;
    type: OrgType;
    plan: string;
    avatar: string;
}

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
    stock: number;
    price: number;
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
    ref: string;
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
    ref: string;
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
    name: string;
    email: string;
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