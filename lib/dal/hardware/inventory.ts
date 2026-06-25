import {db} from "@/drizzle";
import {inventoryItem} from "@/drizzle/schema/inventory-item-schema";
import { eq, isNull, and } from "drizzle-orm";
import {recentActivity} from "@/drizzle/schema/recent-activity-schema";
import {createNotification} from "@/lib/dal/user-notifications";
import {Inventory} from "@/types/utils";
import {supplier} from "@/drizzle/schema/supplier-schema";

type QueryInventory = Inventory;
type MutateInventory = typeof inventoryItem.$inferInsert
type NewActivity = typeof recentActivity.$inferInsert;

export const addInventoryAction = async (data: Omit<MutateInventory, "id" | "organizationId" | "createdBy">, organizationId: string, userId: string, userName: string) => {
    await db.transaction(async (tx) => {
        await tx
            .insert(inventoryItem)
            .values({...data, organizationId, createdBy: userId})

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

export const updateInventoryAction = async (inventoryId: string, organizationId: string, data: Omit<MutateInventory, "id" | "organizationId" | "createdBy">, userId: string, userName: string) => {
    await db.transaction(async (tx) => {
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