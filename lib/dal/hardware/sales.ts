import {sale} from "@/drizzle/schema/sale-schema";
import {db} from "@/drizzle";
import {recentActivity} from "@/drizzle/schema/recent-activity-schema";
import {createNotification} from "@/lib/dal/user-notifications";
import { eq, and, sql, gte, isNull, lt, desc } from "drizzle-orm";
import {inventoryItem} from "@/drizzle/schema/inventory-item-schema";
import {Sale, SaleResult} from "@/types/utils";

type QuerySale = Sale;
type MutateSale = typeof sale.$inferInsert;
type NewActivity = typeof recentActivity.$inferInsert;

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

        await tx
            .insert(sale)
            .values({...data, organizationId, unitPrice: productRow.price, createdBy: userId,})

        const newActivity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "saleCreated",
            title: `Added sale for ${data.quantity} ${data.measurement} of ${productRow.name}`,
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

        // 1. fetch the existing sale to know what to reverse
        const [existing] = await tx
            .select({
                inventoryItemId: sale.inventoryItemId,
                quantity: sale.quantity,
            })
            .from(sale)
            .where(and(eq(sale.id, salesId), eq(sale.organizationId, organizationId)))

        if (!existing) throw new Error("Sale not found")
        if (!existing.inventoryItemId) throw new Error("Product ID not found")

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
        })

        await createNotification(tx, organizationId, {
            type: "sales",
            message: `Sale details for ${productRow.name} updated by ${userName}`,
            href: "/sales",
        }, userId)

        return { ok: true }
    })
}