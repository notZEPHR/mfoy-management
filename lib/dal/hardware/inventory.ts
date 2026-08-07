import {db} from "@/drizzle";
import {inventoryItem} from "@/drizzle/schema/inventory-item-schema";
import { eq, isNull, and, sql, ne } from "drizzle-orm";
import {recentActivity} from "@/drizzle/schema/recent-activity-schema";
import {createNotification} from "@/lib/dal/user-notifications";
import {Inventory} from "@/types/utils";
import {supplier} from "@/drizzle/schema/supplier-schema";
import {expense} from "@/drizzle/schema/expense-schema";
import {productType} from "@/drizzle/schema/product-type-schema";
import {generateSku, buildAttributesKey} from "@/lib/utils";
import {buildChanges, snapshot} from "@/lib/audit";

type QueryInventory = Inventory;
type MutateInventory = typeof inventoryItem.$inferInsert
type NewActivity = typeof recentActivity.$inferInsert;

const INVENTORY_FIELDS = ["name", "category", "typeId", "attributes", "buyingPrice", "sellingPrice", "units", "measurement", "supplierId"] as const

/** One validated import row: supplier as a name, sku/attributesKey derived here. */
export type ImportInventoryRow = {
    name: string
    attributes: Record<string, string>
    units: number
    measurement: MutateInventory["measurement"]
    buyingPrice: number
    sellingPrice: number
    supplierName: string
}

export type InventoryImportResult =
    | { ok: true; inserted: number }
    | { ok: false; reason: "unknown-type" }
    | { ok: false; reason: "unknown-suppliers"; names: string[] }
    | { ok: false; reason: "duplicates"; items: string[] }

export const addInventoryAction = async (data: Omit<MutateInventory, "id" | "organizationId" | "attributesKey" | "createdBy">, organizationId: string, attributesKey: string, userId: string, userName: string) => {
    await db.transaction(async (tx) => {
        if (!data.typeId) {
            throw new Error("Select a product type.");
        }

        const [dupe] = await tx
            .select({ id: inventoryItem.id })
            .from(inventoryItem)
            .where(
                and(
                    eq(inventoryItem.organizationId, organizationId),
                    eq(inventoryItem.typeId, data.typeId),
                    eq(inventoryItem.attributesKey, attributesKey),
                    isNull(inventoryItem.deletedAt),
                ),
            );

        if (dupe) throw new Error("You already have this exact product in inventory.");
        const [inventoryRow] = await tx
            .insert(inventoryItem)
            .values({...data, organizationId, attributesKey, createdBy: userId})
            .returning({ id: inventoryItem.id })

        const units = data.units ?? 0
        const hasPurchase = !!data.supplierId && units > 0

        if (hasPurchase) {
            await tx
                .insert(expense)
                .values({
                    organizationId,
                    type: "purchase",
                    date: new Date(),
                    supplierId: data.supplierId,
                    amount: data.buyingPrice * units,
                    description: "Purchase of goods",
                    createdBy: userId,
                })
        }

        const newActivity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "inventoryCreated",
            title: `Added ${data.name} to inventory`,
            metadata: {
                entity: "inventory",
                entityId: inventoryRow?.id,
                action: "create",
                label: data.name,
                after: snapshot(data as Record<string, unknown>, [...INVENTORY_FIELDS]),
            },
        }
        await tx
            .insert(recentActivity)
            .values(newActivity)

        await createNotification(tx, organizationId, {
            type: "inventory",
            message: `${data.name} was added to inventory by ${userName}`,
            href: "/inventory",
        }, userId)
    })
}

/**
 * Inserts a validated batch of inventory items of one product type, atomically.
 * Category comes from the type; sku and attributesKey are recomputed here (never
 * trusted from the client), and both unique keys — (org, sku) and
 * (org, typeId, attributesKey) — are checked within the batch and against
 * existing items. When recordPurchases is set, one aggregated purchase expense
 * per supplier is written, since the import is the only path a bulk purchase can
 * be recorded (the expense import excludes the purchase type).
 */
export const importInventory = async (
    rows: ImportInventoryRow[],
    typeId: string,
    organizationId: string,
    userId: string,
    userName: string,
    recordPurchases: boolean,
): Promise<InventoryImportResult> => {
    return db.transaction(async (tx): Promise<InventoryImportResult> => {
        const [type] = await tx
            .select({ id: productType.id, category: productType.category, attributes: productType.attributes })
            .from(productType)
            .where(and(eq(productType.id, typeId), eq(productType.organizationId, organizationId), isNull(productType.deletedAt)))

        if (!type) return { ok: false, reason: "unknown-type" }
        const defs = type.attributes

        // Resolve supplier names against live suppliers.
        const supplierRows = await tx
            .select({ id: supplier.id, name: supplier.name })
            .from(supplier)
            .where(and(eq(supplier.organizationId, organizationId), isNull(supplier.deletedAt)))

        const supplierByName = new Map(supplierRows.map((s) => [s.name.trim().toLowerCase(), s.id]))
        const unknown = [...new Set(rows.filter((r) => !supplierByName.has(r.supplierName.trim().toLowerCase())).map((r) => r.supplierName))]
        if (unknown.length > 0) return { ok: false, reason: "unknown-suppliers", names: unknown }

        const prepared = rows.map((r) => ({
            row: r,
            supplierId: supplierByName.get(r.supplierName.trim().toLowerCase())!,
            sku: generateSku(type.category, r.name, defs, r.attributes),
            attributesKey: buildAttributesKey(defs, r.attributes, r.name),
        }))

        // Existing keys: SKU is unique org-wide; attributesKey is unique per type.
        const existing = await tx
            .select({ sku: inventoryItem.sku, typeId: inventoryItem.typeId, attributesKey: inventoryItem.attributesKey })
            .from(inventoryItem)
            .where(and(eq(inventoryItem.organizationId, organizationId), isNull(inventoryItem.deletedAt)))

        const existingSkus = new Set(existing.map((e) => e.sku))
        const existingAttrKeys = new Set(existing.filter((e) => e.typeId === typeId).map((e) => e.attributesKey))

        const seenAttr = new Set<string>()
        const seenSku = new Set<string>()
        const dupes: string[] = []
        prepared.forEach((p) => {
            if (existingAttrKeys.has(p.attributesKey) || seenAttr.has(p.attributesKey)) {
                dupes.push(`${p.row.name} (already in inventory)`)
            } else if (existingSkus.has(p.sku) || seenSku.has(p.sku)) {
                dupes.push(`${p.row.name} (SKU ${p.sku} already used)`)
            }
            seenAttr.add(p.attributesKey)
            seenSku.add(p.sku)
        })
        if (dupes.length > 0) return { ok: false, reason: "duplicates", items: [...new Set(dupes)] }

        await tx.insert(inventoryItem).values(prepared.map((p) => ({
            organizationId,
            name: p.row.name,
            sku: p.sku,
            category: type.category,
            typeId,
            attributes: p.row.attributes,
            attributesKey: p.attributesKey,
            buyingPrice: p.row.buyingPrice,
            sellingPrice: p.row.sellingPrice,
            units: p.row.units,
            measurement: p.row.measurement,
            supplierId: p.supplierId,
            createdBy: userId,
        })))

        // One purchase expense per supplier, summed over that supplier's stocked rows.
        if (recordPurchases) {
            const bySupplier = new Map<string, number>()
            prepared.forEach((p) => {
                if (p.row.units > 0) {
                    bySupplier.set(p.supplierId, (bySupplier.get(p.supplierId) ?? 0) + p.row.buyingPrice * p.row.units)
                }
            })
            const expenses = [...bySupplier.entries()].map(([supplierId, amount]) => ({
                organizationId,
                type: "purchase" as const,
                date: new Date(),
                supplierId,
                amount,
                description: "Purchase of goods (import)",
                createdBy: userId,
            }))
            if (expenses.length > 0) await tx.insert(expense).values(expenses)
        }

        const activity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "inventoryImported",
            title: `Imported ${rows.length} item${rows.length === 1 ? "" : "s"} to inventory`,
            metadata: { entity: "inventory", action: "import", count: rows.length },
        }
        await tx.insert(recentActivity).values(activity)

        await createNotification(tx, organizationId, {
            type: "inventory",
            message: `${rows.length} item${rows.length === 1 ? "" : "s"} imported to inventory by ${userName}`,
            href: "/inventory",
        }, userId)

        return { ok: true, inserted: rows.length }
    })
}

export const getInventoryAction = async (organizationId: string): Promise<QueryInventory[]> => {
    return db
        .select({
            id: inventoryItem.id,
            organizationId: inventoryItem.organizationId,
            name: inventoryItem.name,
            sku: inventoryItem.sku,
            category: inventoryItem.category,
            attributes: inventoryItem.attributes,
            typeId: inventoryItem.typeId,
            attributesKey: inventoryItem.attributesKey,
            buyingPrice: inventoryItem.buyingPrice,
            sellingPrice: inventoryItem.sellingPrice,
            units: inventoryItem.units,
            measurement: inventoryItem.measurement,
            supplierId: inventoryItem.supplierId,
            supplierName: supplier.name,
            createdBy: inventoryItem.createdBy,
            deletedAt: inventoryItem.deletedAt,
            createdAt: inventoryItem.createdAt,
            updatedAt: inventoryItem.updatedAt,
        })
        .from(inventoryItem)
        .leftJoin(supplier, eq(supplier.id, inventoryItem.supplierId))
        .where(
            and(
                eq(inventoryItem.organizationId, organizationId),
                isNull(inventoryItem.deletedAt),
            )
        )
}

export const updateInventoryAction = async (inventoryId: string, organizationId: string, data: Omit<MutateInventory, "id" | "organizationId" | "attributesKey" | "createdBy">, attributesKey: string, userId: string, userName: string) => {
    await db.transaction(async (tx) => {
        if (!data.typeId) {
            throw new Error("Select a product type.");
        }

        const [dupe] = await tx
            .select({ id: inventoryItem.id })
            .from(inventoryItem)
            .where(
                and(
                    eq(inventoryItem.organizationId, organizationId),
                    eq(inventoryItem.typeId, data.typeId),
                    eq(inventoryItem.attributesKey, attributesKey),
                    ne(inventoryItem.id, inventoryId),
                    isNull(inventoryItem.deletedAt),
                ),
            );

        if (dupe) throw new Error("Another item with these exact specs already exists.");

        const [before] = await tx
            .select()
            .from(inventoryItem)
            .where(and(eq(inventoryItem.organizationId, organizationId), eq(inventoryItem.id, inventoryId)))

        await tx
            .update(inventoryItem)
            .set(data)
            .where(
                and(
                    eq(inventoryItem.organizationId, organizationId),
                    eq(inventoryItem.id, inventoryId),
                )
            )

        const newActivity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "inventoryUpdated",
            title: `Updated ${data.name} details`,
            metadata: {
                entity: "inventory",
                entityId: inventoryId,
                action: "update",
                label: data.name,
                changes: buildChanges(before as Record<string, unknown>, data as Record<string, unknown>, [...INVENTORY_FIELDS]),
            },
        }
        await tx
            .insert(recentActivity)
            .values(newActivity)

        await createNotification(tx, organizationId, {
            type: "inventory",
            message: `${data.name} was updated by ${userName}`,
            href: "/inventory",
        }, userId)
    })
}

export const restockInventoryAction = async (data: { inventoryItemId: string, quantity: number, date: string, supplierId?: string | null }, organizationId: string, userId: string, userName: string) => {
    await db.transaction(async (tx) => {
        if (!data.inventoryItemId) throw new Error("Inventory item is required")
        if (!data.quantity || data.quantity <= 0) throw new Error("Quantity must be greater than zero")

        const [item] = await tx
            .update(inventoryItem)
            .set({ units: sql`${inventoryItem.units} + ${data.quantity}` })
            .where(
                and(
                    eq(inventoryItem.id, data.inventoryItemId),
                    eq(inventoryItem.organizationId, organizationId),
                    isNull(inventoryItem.deletedAt),
                )
            )
            .returning({
                name: inventoryItem.name,
                buyingPrice: inventoryItem.buyingPrice,
                supplierId: inventoryItem.supplierId,
            })

        if (!item) throw new Error("Product not found")

        const amount = item.buyingPrice * data.quantity

        await tx.insert(expense).values({
            organizationId,
            type: "purchase",
            date: new Date(data.date),
            receiver: null,
            supplierId: item.supplierId,
            amount,
            description: `Restock of ${item.name} (${data.quantity} units)`,
            createdBy: userId,
        })

        const newActivity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "inventoryRestocked",
            title: `Restocked ${item.name} (+${data.quantity})`,
            metadata: {
                entity: "inventory",
                entityId: data.inventoryItemId,
                action: "restock",
                label: item.name,
                after: { added: data.quantity, cost: amount },
            },
        }
        await tx.insert(recentActivity).values(newActivity)

        await createNotification(tx, organizationId, {
            type: "inventory",
            message: `${item.name} restocked by ${userName}`,
            href: "/inventory",
        }, userId)
    })
}

export const removeInventoryAction = async (inventoryId: string, organizationId: string, userId: string, userName: string) => {
    await db.transaction(async (tx) => {
        const [inventoryRow] = await tx
            .update(inventoryItem)
            .set({ deletedAt: new Date() })
            .where(
                and(
                    eq(inventoryItem.organizationId, organizationId),
                    eq(inventoryItem.id, inventoryId),
                )
            )
            .returning()

        if (!inventoryRow) throw new Error("Failed to delete inventory item")

        const newActivity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "inventoryDeleted",
            title: `Deleted ${inventoryRow.name} from inventory`,
            metadata: {
                entity: "inventory",
                entityId: inventoryId,
                action: "delete",
                label: inventoryRow.name,
                before: snapshot(inventoryRow as Record<string, unknown>, [...INVENTORY_FIELDS]),
            },
        }
        await tx
            .insert(recentActivity)
            .values(newActivity)

        await createNotification(tx, organizationId, {
            type: "inventory",
            message: `${inventoryRow.name} was removed from inventory by ${userName}`,
            href: "/inventory",
        }, userId)
    })
}