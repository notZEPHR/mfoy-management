import {db} from "@/drizzle";
import {inventoryItem} from "@/drizzle/schema/inventory-item-schema";
import { eq, isNull, and, sql, ne } from "drizzle-orm";
import {recentActivity} from "@/drizzle/schema/recent-activity-schema";
import {createNotification} from "@/lib/dal/user-notifications";
import {Inventory} from "@/types/utils";
import {supplier} from "@/drizzle/schema/supplier-schema";
import {expense} from "@/drizzle/schema/expense-schema";

type QueryInventory = Inventory;
type MutateInventory = typeof inventoryItem.$inferInsert
type NewActivity = typeof recentActivity.$inferInsert;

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
        await tx
            .insert(inventoryItem)
            .values({...data, organizationId, attributesKey, createdBy: userId})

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
            .returning({ name: inventoryItem.name })

        if (!inventoryRow) throw new Error("Failed to delete inventory item")

        const newActivity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "inventoryDeleted",
            title: `Deleted ${inventoryRow.name} from inventory`,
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