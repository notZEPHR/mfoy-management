import {sale} from "@/drizzle/schema/sale-schema";
import {db} from "@/drizzle";
import {recentActivity} from "@/drizzle/schema/recent-activity-schema";
import {createNotification} from "@/lib/dal/user-notifications";
import { eq, and, sql, gte, isNull, lt, desc } from "drizzle-orm";
import {inventoryItem} from "@/drizzle/schema/inventory-item-schema";
import {Sale, SaleResult} from "@/types/utils";
import {buildChanges, snapshot} from "@/lib/audit";

type QuerySale = Sale;
type MutateSale = typeof sale.$inferInsert;
type NewActivity = typeof recentActivity.$inferInsert;

const SALE_FIELDS = ["date", "inventoryItemId", "quantity", "measurement", "total", "status"] as const

export const addSalesAction = async (data: Omit<MutateSale, "id" | "organizationId"| "unitPrice" | "createdBy">, organizationId: string, userId: string, userName: string): Promise<SaleResult> => {
    return db.transaction(async (tx): Promise<SaleResult> => {
        if (!data.inventoryItemId) throw new Error("Inventory item is required");
        // Without this, a negative quantity satisfies the `units >= quantity`
        // guard below and the UPDATE adds stock instead of deducting it.
        if (!data.quantity || data.quantity <= 0) throw new Error("Quantity must be greater than zero");

        // The `units >= quantity` guard on the UPDATE is the only stock check. A
        // separate SELECT beforehand would leave a window for a concurrent sale
        // to drain the stock, and would report the wrong reason when it did.
        const [productRow] = await tx
            .update(inventoryItem)
            .set({ units: sql`${inventoryItem.units} - ${data.quantity}`})
            .where(
                and(
                    eq(inventoryItem.organizationId, organizationId),
                    eq(inventoryItem.id, data.inventoryItemId),
                    isNull(inventoryItem.deletedAt),
                    gte(inventoryItem.units, data.quantity),
                )
            )
            .returning({ price: inventoryItem.sellingPrice, name: inventoryItem.name })

        // The UPDATE matched nothing: either the product is gone, or stock is
        // short. Only this path pays for the extra read that tells them apart.
        if (!productRow) {
            const [current] = await tx
                .select({ units: inventoryItem.units, name: inventoryItem.name })
                .from(inventoryItem)
                .where(
                    and(
                        eq(inventoryItem.id, data.inventoryItemId),
                        eq(inventoryItem.organizationId, organizationId),
                        isNull(inventoryItem.deletedAt),
                    )
                )

            if (!current) return { ok: false, reason: "product-not-found" }
            return {
                ok: false,
                reason: "insufficient-stock",
                productName: current.name,
                available: current.units,
            }
        }

        const [saleRow] = await tx
            .insert(sale)
            .values({...data, organizationId, unitPrice: productRow.price, createdBy: userId,})
            .returning({ id: sale.id })

        const newActivity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "saleCreated",
            title: `Added sale for ${data.quantity} ${data.measurement} of ${productRow.name}`,
            metadata: {
                entity: "sale",
                entityId: saleRow?.id,
                action: "create",
                label: productRow.name,
                after: snapshot(data as Record<string, unknown>, [...SALE_FIELDS]),
            },
        }
        await tx
            .insert(recentActivity)
            .values(newActivity)

        await createNotification(tx, organizationId, {
            type: "sales",
            message: `Sale recorded by ${userName}`,
            href: "/sales",
        }, userId)

        return { ok: true }
    })
}

export type ImportSaleInput = {
    date: Date
    product: string
    quantity: number
    status: "completed" | "pending"
}

export type SalesImportResult =
    | { ok: true; inserted: number }
    | { ok: false; reason: "unknown-products"; names: string[] }
    | { ok: false; reason: "ambiguous-products"; names: string[] }
    | { ok: false; reason: "insufficient-stock"; shortfalls: { product: string; available: number; requested: number }[] }

/**
 * Imports a batch of sales atomically. Product names are resolved against live
 * inventory, prices and totals are derived from the product record, and stock is
 * checked in aggregate before any deduction — so either the whole file lands or
 * none of it does, and a rejected import leaves stock untouched.
 *
 * Every expected failure is returned as data rather than thrown, so its reason
 * survives the Server Function boundary React redacts in production.
 */
export const importSales = async (
    rows: ImportSaleInput[],
    organizationId: string,
    userId: string,
    userName: string,
): Promise<SalesImportResult> => {
    return db.transaction(async (tx): Promise<SalesImportResult> => {
        const items = await tx
            .select({
                id: inventoryItem.id,
                name: inventoryItem.name,
                sellingPrice: inventoryItem.sellingPrice,
                measurement: inventoryItem.measurement,
                units: inventoryItem.units,
            })
            .from(inventoryItem)
            .where(and(eq(inventoryItem.organizationId, organizationId), isNull(inventoryItem.deletedAt)))

        // A name can map to zero, one, or several products; only a lone match is usable.
        const byName = new Map<string, typeof items>()
        for (const item of items) {
            const key = item.name.trim().toLowerCase()
            byName.set(key, [...(byName.get(key) ?? []), item])
        }

        const unknown = new Set<string>()
        const ambiguous = new Set<string>()
        const resolved: { row: ImportSaleInput; item: typeof items[number] }[] = []

        for (const row of rows) {
            const matches = byName.get(row.product.trim().toLowerCase()) ?? []
            if (matches.length === 0) unknown.add(row.product)
            else if (matches.length > 1) ambiguous.add(row.product)
            else resolved.push({ row, item: matches[0]! })
        }

        // Resolution problems are reported before, and instead of, any stock work.
        if (unknown.size > 0) return { ok: false, reason: "unknown-products", names: [...unknown] }
        if (ambiguous.size > 0) return { ok: false, reason: "ambiguous-products", names: [...ambiguous] }

        // Total demand per product, weighed against one stock figure each.
        const demand = new Map<string, number>()
        for (const { row, item } of resolved) {
            demand.set(item.id, (demand.get(item.id) ?? 0) + row.quantity)
        }

        const shortfalls: { product: string; available: number; requested: number }[] = []
        for (const [id, requested] of demand) {
            const item = items.find((i) => i.id === id)!
            if (requested > item.units) {
                shortfalls.push({ product: item.name, available: item.units, requested })
            }
        }
        if (shortfalls.length > 0) return { ok: false, reason: "insufficient-stock", shortfalls }

        // One guarded deduction per product. The check above already proved these
        // pass; the gte guard is a backstop against a concurrent sale, and a miss
        // throws to roll the whole batch back.
        for (const [id, requested] of demand) {
            const [updated] = await tx
                .update(inventoryItem)
                .set({ units: sql`${inventoryItem.units} - ${requested}` })
                .where(and(
                    eq(inventoryItem.id, id),
                    eq(inventoryItem.organizationId, organizationId),
                    isNull(inventoryItem.deletedAt),
                    gte(inventoryItem.units, requested),
                ))
                .returning({ id: inventoryItem.id })
            if (!updated) throw new Error("Stock changed during import. Please try again.")
        }

        await tx.insert(sale).values(
            resolved.map(({ row, item }) => ({
                organizationId,
                date: row.date,
                inventoryItemId: item.id,
                quantity: row.quantity,
                measurement: item.measurement,
                unitPrice: item.sellingPrice,
                total: item.sellingPrice * row.quantity,
                status: row.status,
                createdBy: userId,
            }))
        )

        const activity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "saleImported",
            title: `Imported ${resolved.length} sale${resolved.length === 1 ? "" : "s"}`,
            metadata: { entity: "sale", action: "import", count: resolved.length },
        }
        await tx.insert(recentActivity).values(activity)

        await createNotification(tx, organizationId, {
            type: "sales",
            message: `${resolved.length} sale${resolved.length === 1 ? "" : "s"} imported by ${userName}`,
            href: "/sales",
        }, userId)

        return { ok: true, inserted: resolved.length }
    })
}

export const getSalesAction = async (organizationId: string, year: number, month: number): Promise<QuerySale[]> => {
    const startOfMonth = new Date(year, month - 1, 1);
    const startOfNextMonth = new Date(year, month, 1);

    return db
        .select({
            id: sale.id,
            organizationId: sale.organizationId,
            date: sale.date,
            inventoryItemId: sale.inventoryItemId,
            productName: inventoryItem.name,
            quantity: sale.quantity,
            measurement: sale.measurement,
            unitPrice: sale.unitPrice,
            total: sale.total,
            status: sale.status,
            invoiceId: sale.invoiceId,
            createdBy: sale.createdBy,
            deletedAt: sale.deletedAt,
            createdAt: sale.createdAt,
            updatedAt: sale.updatedAt,
        })
        .from(sale)
        .leftJoin(inventoryItem, eq(inventoryItem.id, sale.inventoryItemId))
        .where(
            and(
                eq(sale.organizationId, organizationId),
                isNull(sale.deletedAt),
                gte(sale.date, startOfMonth),
                lt(sale.date, startOfNextMonth),
            )
        )
        .orderBy(desc(sale.date))
}

export const updateSalesAction = async (salesId: string, organizationId: string, data: Omit<MutateSale, "id" | "organizationId" | "unitPrice">, userId: string, userName: string): Promise<SaleResult> => {
    return db.transaction(async (tx): Promise<SaleResult> => {
        if (!data.inventoryItemId) throw new Error("Inventory item is required")
        if (!data.quantity || data.quantity <= 0) throw new Error("Quantity must be greater than zero")

        // 1. fetch the existing sale to know what to reverse (and to diff for the audit trail)
        const [existing] = await tx
            .select({
                inventoryItemId: sale.inventoryItemId,
                quantity: sale.quantity,
                date: sale.date,
                measurement: sale.measurement,
                total: sale.total,
                status: sale.status,
                invoiceId: sale.invoiceId,
            })
            .from(sale)
            .where(and(eq(sale.id, salesId), eq(sale.organizationId, organizationId)))

        if (!existing) throw new Error("Sale not found")
        if (!existing.inventoryItemId) throw new Error("Product ID not found")
        // A sale on an invoice is locked — its figures are snapshotted on a document.
        if (existing.invoiceId) throw new Error("This sale is on an invoice. Void the invoice before editing it.")

        // 2. decide before writing anything. Returning after the restore below
        //    would commit it without the matching deduction, inflating stock.
        const [target] = await tx
            .select({ units: inventoryItem.units, name: inventoryItem.name })
            .from(inventoryItem)
            .where(and(
                eq(inventoryItem.id, data.inventoryItemId),
                eq(inventoryItem.organizationId, organizationId),
                isNull(inventoryItem.deletedAt),
            ))

        if (!target) return { ok: false, reason: "product-not-found" }

        // Editing a sale of the same product frees up its original quantity.
        const available = target.units + (existing.inventoryItemId === data.inventoryItemId ? existing.quantity : 0)
        if (available < data.quantity) {
            return { ok: false, reason: "insufficient-stock", productName: target.name, available }
        }

        // 3. restore stock for the OLD item/quantity
        await tx
            .update(inventoryItem)
            .set({ units: sql`${inventoryItem.units} + ${existing.quantity}` })
            .where(and(
                eq(inventoryItem.organizationId, organizationId),
                eq(inventoryItem.id, existing.inventoryItemId),
            ))

        // 4. deduct stock for the NEW item/quantity, guarding against oversell
        const [productRow] = await tx
            .update(inventoryItem)
            .set({ units: sql`${inventoryItem.units} - ${data.quantity}` })
            .where(and(
                eq(inventoryItem.id, data.inventoryItemId),
                eq(inventoryItem.organizationId, organizationId),
                isNull(inventoryItem.deletedAt),
                gte(inventoryItem.units, data.quantity),
            ))
            .returning({ name: inventoryItem.name })

        // Step 2 already proved the stock covers this, so a miss here means the
        // row changed under the transaction. Throw to roll the restore back.
        if (!productRow) throw new Error("Failed to update product stock. Please try again later")

        // 5. update the sale row
        await tx
            .update(sale)
            .set(data)
            .where(and(eq(sale.id, salesId), eq(sale.organizationId, organizationId)))

        // 6. activity + notification (your existing code)
        await tx.insert(recentActivity).values({
            organizationId, userId, userName,
            type: "saleUpdated",
            title: `Updated sale details for ${productRow.name}`,
            metadata: {
                entity: "sale",
                entityId: salesId,
                action: "update",
                label: productRow.name,
                changes: buildChanges(existing as Record<string, unknown>, data as Record<string, unknown>, [...SALE_FIELDS]),
            },
        })

        await createNotification(tx, organizationId, {
            type: "sales",
            message: `Sale details for ${productRow.name} updated by ${userName}`,
            href: "/sales",
        }, userId)

        return { ok: true }
    })
}