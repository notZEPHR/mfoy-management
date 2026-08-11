import {db} from "@/drizzle";
import {sale} from "@/drizzle/schema/sale-schema";
import {invoice} from "@/drizzle/schema/invoice-schema";
import {invoiceItem} from "@/drizzle/schema/invoice-item-schema";
import {invoiceSettings} from "@/drizzle/schema/invoice-settings-schema";
import {paymentAccount} from "@/drizzle/schema/payment-account-schema";
import {inventoryItem} from "@/drizzle/schema/inventory-item-schema";
import {organization} from "@/drizzle/schema/auth-schema";
import {recentActivity} from "@/drizzle/schema/recent-activity-schema";
import {createNotification} from "@/lib/dal/user-notifications";
import {and, asc, desc, eq, gte, inArray, isNull, lt, sql} from "drizzle-orm";
import {deriveInvoiceStatus, type InvoiceDocument, type PaymentAccountSnapshot} from "@/lib/invoice";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]

export type InvoicedSaleLine = { inventoryItemId: string; quantity: number }

export type InvoicedSaleInput = {
    customerName: string
    customerPhone: string | null
    customerTin: string | null
    lines: InvoicedSaleLine[]
    date: Date
    dueDate: Date
    status: "completed" | "pending"
    notes: string | null
    paymentAccountIds: string[]
}

export type InvoicedSaleResult =
    | { ok: true; invoiceId: string; invoiceNumber: string }
    | { ok: false; reason: "no-products" }
    | { ok: false; reason: "unknown-products"; ids: string[] }
    | { ok: false; reason: "insufficient-stock"; shortfalls: { product: string; available: number; requested: number }[] }

/**
 * Atomically bumps the org's invoice counter and returns the next formatted
 * number. The upsert holds a row lock, so concurrent creates serialize and never
 * collide; it also creates the settings row on first use. The counter resets to 1
 * on the first invoice of a new year (the CASE compares the stored counter_year
 * against the current one). In every case — same-year increment, year reset, or
 * first-ever insert — the number just used is `nextNumber - 1`, so the padding
 * (min 4 digits) simply widens past 9999 without ever colliding. Returns the
 * settings row too, so the caller can snapshot business details in the same read.
 */
const nextInvoiceNumber = async (tx: Tx, organizationId: string, year: number) => {
    const [settings] = await tx
        .insert(invoiceSettings)
        .values({organizationId, counterYear: year, nextNumber: 2})
        .onConflictDoUpdate({
            target: invoiceSettings.organizationId,
            set: {
                nextNumber: sql`CASE WHEN ${invoiceSettings.counterYear} = ${year} THEN ${invoiceSettings.nextNumber} + 1 ELSE 2 END`,
                counterYear: year,
            },
        })
        .returning()

    if (!settings) throw new Error("Failed to generate invoice number")

    const seq = settings.nextNumber - 1
    const number = `${settings.invoicePrefix}-${year}-${String(seq).padStart(4, "0")}`
    return {number, settings}
}

/**
 * Records one or more sales for a single customer AND generates an invoice for
 * them, atomically. Stock is validated and deducted per line (same guard as the
 * sales import), business details + selected payment accounts are snapshotted,
 * and the sales are linked to the invoice via `sale.invoiceId`. Expected failures
 * are returned as data so the reason survives the Server Function boundary.
 */
export const createInvoicedSale = async (
    input: InvoicedSaleInput,
    organizationId: string,
    userId: string,
    userName: string,
): Promise<InvoicedSaleResult> => {
    return db.transaction(async (tx): Promise<InvoicedSaleResult> => {
        // Aggregate demand per product so a product listed twice is checked once.
        const demand = new Map<string, number>()
        for (const line of input.lines) {
            if (!line.inventoryItemId || line.quantity <= 0) continue
            demand.set(line.inventoryItemId, (demand.get(line.inventoryItemId) ?? 0) + line.quantity)
        }
        if (demand.size === 0) return {ok: false, reason: "no-products"}

        const ids = [...demand.keys()]
        const products = await tx
            .select({
                id: inventoryItem.id,
                name: inventoryItem.name,
                sku: inventoryItem.sku,
                sellingPrice: inventoryItem.sellingPrice,
                measurement: inventoryItem.measurement,
                units: inventoryItem.units,
            })
            .from(inventoryItem)
            .where(and(
                eq(inventoryItem.organizationId, organizationId),
                inArray(inventoryItem.id, ids),
                isNull(inventoryItem.deletedAt),
            ))

        const byId = new Map(products.map((p) => [p.id, p]))
        const unknown = ids.filter((id) => !byId.has(id))
        if (unknown.length > 0) return {ok: false, reason: "unknown-products", ids: unknown}

        const shortfalls = [...demand.entries()]
            .filter(([id, qty]) => qty > byId.get(id)!.units)
            .map(([id, qty]) => ({product: byId.get(id)!.name, available: byId.get(id)!.units, requested: qty}))
        if (shortfalls.length > 0) return {ok: false, reason: "insufficient-stock", shortfalls}

        // Guarded deduction per product. The check above already proved these pass;
        // a miss means the row changed under the transaction, so throw to roll back.
        for (const [id, qty] of demand) {
            const [updated] = await tx
                .update(inventoryItem)
                .set({units: sql`${inventoryItem.units} - ${qty}`})
                .where(and(
                    eq(inventoryItem.id, id),
                    eq(inventoryItem.organizationId, organizationId),
                    isNull(inventoryItem.deletedAt),
                    gte(inventoryItem.units, qty),
                ))
                .returning({id: inventoryItem.id})
            if (!updated) throw new Error("Stock changed during sale. Please try again.")
        }

        // Number + settings snapshot (atomic), then the business name fallback.
        const {number: invoiceNumber, settings} = await nextInvoiceNumber(tx, organizationId, input.date.getFullYear())
        // The business name is always the current organization name (single source
        // of truth) — snapshotted here so a later rename never restyles old invoices.
        const [org] = await tx.select({name: organization.name}).from(organization).where(eq(organization.id, organizationId))
        const businessName = org?.name ?? "Business"

        // Payment accounts snapshot (only the ones the user kept for this invoice).
        let accountsSnapshot: PaymentAccountSnapshot[] = []
        if (input.paymentAccountIds.length > 0) {
            const accounts = await tx
                .select()
                .from(paymentAccount)
                .where(and(
                    eq(paymentAccount.organizationId, organizationId),
                    inArray(paymentAccount.id, input.paymentAccountIds),
                    isNull(paymentAccount.deletedAt),
                ))
                .orderBy(asc(paymentAccount.sortOrder), asc(paymentAccount.createdAt))
            accountsSnapshot = accounts.map((a) => ({
                type: a.type,
                label: a.label,
                accountName: a.accountName,
                number: a.number,
            }))
        }

        // Priced line items (drop empty rows).
        const lineData = input.lines
            .filter((l) => l.inventoryItemId && l.quantity > 0)
            .map((l) => {
                const p = byId.get(l.inventoryItemId)!
                return {
                    inventoryItemId: l.inventoryItemId,
                    name: p.name,
                    sku: p.sku,
                    quantity: l.quantity,
                    unitPrice: p.sellingPrice,
                    total: p.sellingPrice * l.quantity,
                    measurement: p.measurement,
                }
            })

        const subtotal = lineData.reduce((s, l) => s + l.total, 0)
        const taxRate = settings.defaultTaxRate
        const taxAmount = Math.round((subtotal * taxRate) / 100)
        const totalAmount = subtotal + taxAmount

        const [inv] = await tx
            .insert(invoice)
            .values({
                organizationId,
                invoiceNumber,
                issueDate: input.date,
                dueDate: input.dueDate,
                businessName,
                businessAddress: settings.businessAddress,
                businessTin: settings.businessTin,
                businessEmail: settings.businessEmail,
                customerName: input.customerName,
                customerPhone: input.customerPhone,
                customerTin: input.customerTin,
                paymentAccounts: accountsSnapshot,
                taxRate,
                subtotal,
                taxAmount,
                totalAmount,
                notes: input.notes ?? settings.defaultNotes ?? null,
                createdBy: userId,
            })
            .returning({id: invoice.id})

        if (!inv) throw new Error("Failed to create invoice")

        await tx.insert(sale).values(lineData.map((l) => ({
            organizationId,
            date: input.date,
            inventoryItemId: l.inventoryItemId,
            quantity: l.quantity,
            measurement: l.measurement,
            unitPrice: l.unitPrice,
            total: l.total,
            status: input.status,
            invoiceId: inv.id,
            createdBy: userId,
        })))

        await tx.insert(invoiceItem).values(lineData.map((l) => ({
            invoiceId: inv.id,
            name: l.name,
            sku: l.sku,
            quantity: l.quantity,
            unitPrice: l.unitPrice,
            total: l.total,
        })))

        await tx.insert(recentActivity).values({
            organizationId,
            userId,
            userName,
            type: "invoiceCreated",
            title: `Created invoice ${invoiceNumber} for ${input.customerName}`,
            metadata: {
                entity: "invoice",
                entityId: inv.id,
                action: "create",
                label: `${invoiceNumber} · ${input.customerName}`,
                after: {items: lineData.length, total: totalAmount, status: input.status},
            },
        })

        await createNotification(tx, organizationId, {
            type: "sales",
            message: `Invoice ${invoiceNumber} created for ${input.customerName} by ${userName}`,
            href: "/invoices",
        }, userId)

        return {ok: true, invoiceId: inv.id, invoiceNumber}
    })
}

/**
 * Invoices for the list page. `anyPending` aggregates the linked sales (the source
 * of truth) so the client can derive the paid/pending/overdue chip.
 */
export const listInvoices = async (organizationId: string) => {
    // Correlated subqueries via the query builder (NOT a raw sql`` template): a bare
    // ${invoice.id} inside sql`` emits an UNqualified "id", which the subquery binds to
    // its own table (e.g. invoice_item.id) instead of the outer invoice.id — silently
    // returning 0 rows. The builder qualifies both sides ("invoice"."id"), so it correlates.
    const itemCount = db
        .select({n: sql<number>`count(*)::int`})
        .from(invoiceItem)
        .where(eq(invoiceItem.invoiceId, invoice.id))

    const anyPending = db
        .select({p: sql<boolean>`bool_or(${sale.status} = 'pending')`})
        .from(sale)
        .where(and(eq(sale.invoiceId, invoice.id), isNull(sale.deletedAt)))

    return db
        .select({
            id: invoice.id,
            invoiceNumber: invoice.invoiceNumber,
            issueDate: invoice.issueDate,
            dueDate: invoice.dueDate,
            customerName: invoice.customerName,
            totalAmount: invoice.totalAmount,
            itemCount: sql<number>`(${itemCount})`,
            anyPending: sql<boolean>`COALESCE((${anyPending}), false)`,
        })
        .from(invoice)
        .where(and(eq(invoice.organizationId, organizationId), isNull(invoice.deletedAt)))
        .orderBy(desc(invoice.issueDate), desc(invoice.createdAt))
}

/**
 * Flags invoices that have just crossed their due date while still unpaid, posting a
 * one-time in-app notification to the owning org and stamping overdueNotifiedAt so a
 * later run never re-notifies. Cross-org (the daily cron runs for everyone); returns
 * how many invoices were newly flagged. Idempotent: a QStash retry re-processes only
 * the not-yet-stamped rows.
 */
export const notifyOverdueInvoices = async (now: Date = new Date()): Promise<number> => {
    return db.transaction(async (tx) => {
        // A pending, non-deleted linked sale is the source of truth for "unpaid"
        // (mirrors deriveInvoiceStatus). Built via the query builder so the correlation
        // qualifies as "sale"."invoice_id" = "invoice"."id"; a raw sql`` ${invoice.id}
        // would emit a bare "id" that binds to sale.id and silently match nothing.
        const stillUnpaid = tx
            .select({one: sql`1`})
            .from(sale)
            .where(and(
                eq(sale.invoiceId, invoice.id),
                eq(sale.status, "pending"),
                isNull(sale.deletedAt),
            ))

        const due = await tx
            .select({
                id: invoice.id,
                organizationId: invoice.organizationId,
                invoiceNumber: invoice.invoiceNumber,
                customerName: invoice.customerName,
            })
            .from(invoice)
            .where(and(
                isNull(invoice.deletedAt),
                isNull(invoice.overdueNotifiedAt),
                lt(invoice.dueDate, now),
                sql`EXISTS (${stillUnpaid})`,
            ))

        if (due.length === 0) return 0

        for (const inv of due) {
            await createNotification(tx, inv.organizationId, {
                type: "sales",
                message: `Invoice ${inv.invoiceNumber} for ${inv.customerName} is overdue`,
                href: "/invoices",
            })
        }

        // Stamp last, in the same transaction: if any notification insert threw, the
        // whole run rolls back unstamped and retries cleanly rather than marking an
        // invoice notified whose notification never landed.
        await tx
            .update(invoice)
            .set({overdueNotifiedAt: now})
            .where(inArray(invoice.id, due.map((d) => d.id)))

        return due.length
    })
}

/**
 * Records payment for an invoice by flipping its still-pending linked sales to
 * completed — the sale stays the source of truth, so the invoice's status
 * re-derives to "paid". Returns whether there was anything to mark.
 */
export const markInvoicePaid = async (id: string, organizationId: string, userId: string, userName: string) => {
    return db.transaction(async (tx) => {
        const [inv] = await tx
            .select({invoiceNumber: invoice.invoiceNumber, customerName: invoice.customerName})
            .from(invoice)
            .where(and(eq(invoice.id, id), eq(invoice.organizationId, organizationId), isNull(invoice.deletedAt)))
            .limit(1)
        if (!inv) throw new Error("Invoice not found")

        const updated = await tx
            .update(sale)
            .set({status: "completed"})
            .where(and(
                eq(sale.invoiceId, id),
                eq(sale.organizationId, organizationId),
                eq(sale.status, "pending"),
                isNull(sale.deletedAt),
            ))
            .returning({id: sale.id})

        if (updated.length === 0) return {alreadyPaid: true}

        await tx.insert(recentActivity).values({
            organizationId,
            userId,
            userName,
            type: "invoicePaid",
            title: `Recorded payment for invoice ${inv.invoiceNumber}`,
            metadata: {
                entity: "invoice",
                entityId: id,
                action: "status",
                label: `${inv.invoiceNumber} · ${inv.customerName}`,
                changes: [{field: "status", from: "pending", to: "completed"}],
            },
        })

        return {alreadyPaid: false}
    })
}

/**
 * Voids an invoice: soft-deletes the document and unlinks its sales (which remain
 * as real sales — voiding the paperwork doesn't reverse the sale or restock).
 */
export const voidInvoice = async (id: string, organizationId: string, userId: string, userName: string) => {
    return db.transaction(async (tx) => {
        const [inv] = await tx
            .update(invoice)
            .set({deletedAt: new Date()})
            .where(and(eq(invoice.id, id), eq(invoice.organizationId, organizationId), isNull(invoice.deletedAt)))
            .returning({invoiceNumber: invoice.invoiceNumber, customerName: invoice.customerName})
        if (!inv) throw new Error("Invoice not found")

        await tx
            .update(sale)
            .set({invoiceId: null})
            .where(and(eq(sale.invoiceId, id), eq(sale.organizationId, organizationId)))

        await tx.insert(recentActivity).values({
            organizationId,
            userId,
            userName,
            type: "invoiceVoided",
            title: `Voided invoice ${inv.invoiceNumber}`,
            metadata: {
                entity: "invoice",
                entityId: id,
                action: "delete",
                label: `${inv.invoiceNumber} · ${inv.customerName}`,
            },
        })
    })
}

/** The full invoice for the preview/download document, or null. */
export const getInvoiceDocument = async (id: string, organizationId: string): Promise<InvoiceDocument | null> => {
    const [inv] = await db
        .select()
        .from(invoice)
        .where(and(eq(invoice.id, id), eq(invoice.organizationId, organizationId), isNull(invoice.deletedAt)))
        .limit(1)
    if (!inv) return null

    const items = await db
        .select({name: invoiceItem.name, quantity: invoiceItem.quantity, unitPrice: invoiceItem.unitPrice, total: invoiceItem.total})
        .from(invoiceItem)
        .where(eq(invoiceItem.invoiceId, id))

    const [pending] = await db
        .select({anyPending: sql<boolean>`COALESCE(bool_or(${sale.status} = 'pending'), false)`})
        .from(sale)
        .where(and(eq(sale.invoiceId, id), isNull(sale.deletedAt)))

    const anyPending = pending?.anyPending ?? false

    return {
        invoiceNumber: inv.invoiceNumber,
        issueDate: inv.issueDate,
        dueDate: inv.dueDate,
        status: deriveInvoiceStatus(anyPending, inv.dueDate),
        business: {name: inv.businessName, address: inv.businessAddress, tin: inv.businessTin, email: inv.businessEmail},
        customer: {name: inv.customerName, phone: inv.customerPhone, tin: inv.customerTin},
        items,
        paymentAccounts: inv.paymentAccounts,
        taxRate: inv.taxRate,
        subtotal: inv.subtotal,
        taxAmount: inv.taxAmount,
        totalAmount: inv.totalAmount,
        notes: inv.notes,
    }
}
