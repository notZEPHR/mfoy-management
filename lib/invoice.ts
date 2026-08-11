// Shared invoice types. Dependency-free so the Drizzle schema can import the
// snapshot type without a circular reference.

export type PaymentAccountType = "bank" | "mobile"

// A receiving account (bank or mobile money) as frozen onto an invoice at
// creation. The editable source of truth lives in the `payment_account` table;
// this is the immutable copy the document carries so an old invoice never changes
// when settings change.
export type PaymentAccountSnapshot = {
    type: PaymentAccountType
    label: string
    accountName?: string | null
    number: string
}

// Payment status is derived, never stored: the sale's completed/pending is the
// source of truth, and "overdue" is a pending invoice past its due date.
export type InvoiceStatus = "completed" | "pending" | "overdue"

export const deriveInvoiceStatus = (
    anyPending: boolean,
    dueDate: Date | string,
    now: Date = new Date(),
): InvoiceStatus => {
    if (!anyPending) return "completed"
    return new Date(dueDate) < now ? "overdue" : "pending"
}

// The full shape the invoice template renders from — the frozen snapshot plus its
// line items and derived status.
export type InvoiceDocument = {
    invoiceNumber: string
    issueDate: Date | string
    dueDate: Date | string
    status: InvoiceStatus
    business: { name: string; address: string | null; tin: string | null; email: string | null }
    customer: { name: string; phone: string | null; tin: string | null }
    items: { name: string; quantity: number; unitPrice: number; total: number }[]
    paymentAccounts: PaymentAccountSnapshot[]
    taxRate: number
    subtotal: number
    taxAmount: number
    totalAmount: number
    notes: string | null
}
