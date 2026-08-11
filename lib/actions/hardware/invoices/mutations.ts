'use server'

import z from "zod";
import {requirePermission, hasPermission} from "@/lib/permissions/resolve";
import {InvoicedSaleSchema} from "@/lib/form-schemas";
import {rawTin} from "@/lib/utils";
import {createInvoicedSale, markInvoicePaid, voidInvoice, type InvoicedSaleResult} from "@/lib/dal/hardware/invoices";

type InvoicedSaleValues = z.infer<typeof InvoicedSaleSchema>

/**
 * Records a sale (one or many lines for one customer) and generates its invoice.
 * Needs both `sales.create` (it writes sales + deducts stock) and `invoices.create`
 * (it mints the invoice). Expected failures come back as data.
 */
export const addInvoicedSale = async (data: InvoicedSaleValues): Promise<InvoicedSaleResult> => {
    const {organizationId, userId, userName} = await requirePermission("sales", "create")
    if (!(await hasPermission("invoices", "create"))) throw new Error("Unauthorized")

    const parsed = InvoicedSaleSchema.safeParse(data)
    if (!parsed.success) throw new Error("The invoice details were not in the expected format.")
    const d = parsed.data

    return createInvoicedSale(
        {
            customerName: d.customerName.trim(),
            customerPhone: d.customerPhone?.trim() || null,
            customerTin: rawTin(d.customerTin) || null,
            lines: d.lines.map((l) => ({inventoryItemId: l.inventoryItemId, quantity: l.quantity})),
            date: new Date(d.date),
            dueDate: new Date(d.dueDate),
            status: d.status,
            notes: d.notes?.trim() || null,
            paymentAccountIds: d.paymentAccountIds,
        },
        organizationId,
        userId,
        userName,
    )
}

/** Record payment: flips the invoice's pending sales to completed. Owner/editor. */
export const recordInvoicePayment = async (id: string) => {
    const {organizationId, userId, userName} = await requirePermission("invoices", "edit")
    return markInvoicePaid(id, organizationId, userId, userName)
}

/** Void an invoice: soft-delete + unlink its sales. */
export const voidInvoiceAction = async (id: string) => {
    const {organizationId, userId, userName} = await requirePermission("invoices", "delete")
    return voidInvoice(id, organizationId, userId, userName)
}
