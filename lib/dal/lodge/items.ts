import {LodgeItem} from "@/types/utils";
import {recentActivity} from "@/drizzle/schema/recent-activity-schema";
import {lodgeItem} from "@/drizzle/schema/lodge-item-schema";
import {expense} from "@/drizzle/schema/expense-schema";
import {db} from "@/drizzle";
import {createNotification} from "@/lib/dal/user-notifications";
import { eq, and, isNull, sql, asc, or, inArray } from "drizzle-orm";

type QueryLodgeItem = LodgeItem;
type MutateLodgeItem = typeof lodgeItem.$inferInsert;
type NewActivity = typeof recentActivity.$inferInsert;

const LEAD_DAYS = 14;

// The day boundary the reminder cooldown resets on. Must match the timezone the
// QStash schedule is anchored to (its cron is UTC unless a tz was set on the
// schedule), otherwise the reset and the fire time drift apart and land back in
// the every-other-day bug below.
const REMINDER_TIMEZONE = "UTC";

const isLowStock = sql<boolean>`
    ${lodgeItem.reorderThreshold} IS NOT NULL
    AND ${lodgeItem.units} <= ${lodgeItem.reorderThreshold}
`;

// An item stays low/due until someone acts on it, so it matches every run. Without
// this the owner is SMSed on every cron pass — and a QStash retry or a manual
// re-trigger double-sends within the same run window.
//
// Deliberately a calendar-day boundary, not a rolling 24h window. The stamp is
// written *after* the sends complete, so a 24h window put it a second or two past
// the next day's fire time and the run was skipped — reminders went out every
// other day. Resetting at midnight makes the check independent of how long a run
// takes.
const isOffCooldown = sql<boolean>`
    ${lodgeItem.lastRemindedAt} IS NULL
    OR ${lodgeItem.lastRemindedAt} < date_trunc('day', now() AT TIME ZONE ${REMINDER_TIMEZONE})
`;

const isDueSoon = sql<boolean>`
    ${lodgeItem.replaceEveryDays} IS NOT NULL
    AND ${lodgeItem.lastReplacedAt} IS NOT NULL
    AND now() >= (
        ${lodgeItem.lastReplacedAt}
        + make_interval(days => ${lodgeItem.replaceEveryDays} - ${LEAD_DAYS})
    )
`;

const nextDueAt = sql<Date | null>`
    CASE
        WHEN ${lodgeItem.replaceEveryDays} IS NOT NULL
         AND ${lodgeItem.lastReplacedAt} IS NOT NULL
        THEN ${lodgeItem.lastReplacedAt}
             + make_interval(days => ${lodgeItem.replaceEveryDays})
        ELSE NULL
    END
`;

const activeRow = (organizationId: string) =>
    and(eq(lodgeItem.organizationId, organizationId), isNull(lodgeItem.deletedAt));

export type LodgeItemRow = Awaited<ReturnType<typeof getItemAction>>[number];

export const addItemAction = async (data: Omit<MutateLodgeItem, "organizationId" | "createdBy">, organizationId: string, userId: string, userName: string) => {
    await db.transaction(async (tx) => {
        await tx
            .insert(lodgeItem)
            .values({ ...data, organizationId, createdBy: userId })

        const newActivity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "itemCreated",
            title: `Added ${data.units} ${data.name}`,
        }
        await tx
            .insert(recentActivity)
            .values(newActivity)

        await createNotification(tx, organizationId, {
            type: "items",
            message: `${data.units} ${data.name} added by ${userName}`,
            href: "/items",
        }, userId)
    })
}

export const getItemAction = async (organizationId: string): Promise<QueryLodgeItem[]> => {
    return db
        .select({
            id: lodgeItem.id,
            organizationId: lodgeItem.organizationId,
            name: lodgeItem.name,
            units: lodgeItem.units,
            reorderThreshold: lodgeItem.reorderThreshold,
            replaceEveryDays: lodgeItem.replaceEveryDays,
            lastReplacedAt: lodgeItem.lastReplacedAt,
            perCheckInUnits: lodgeItem.perCheckInUnits,
            lastRemindedAt: lodgeItem.lastRemindedAt,
            createdBy: lodgeItem.createdBy,
            createdAt: lodgeItem.createdAt,
            updatedAt: lodgeItem.updatedAt,
            deletedAt: lodgeItem.deletedAt,
            isLowStock,
            isDueSoon,
            nextDueAt,
        })
        .from(lodgeItem)
        .where(activeRow(organizationId))
        .orderBy(asc(sql`lower(${lodgeItem.name})`));
}

export const getLodgeItemById = async (organizationId: string, id: string) => {
    const [row] = await db
        .select()
        .from(lodgeItem)
        .where(and(activeRow(organizationId), eq(lodgeItem.id, id)))
        .limit(1);
    return row ?? null;
}

export const updateItemAction = async (itemId: string, organizationId: string, data: Omit<MutateLodgeItem, "id" | "organizationId">, userId: string, userName: string) => {
    await db.transaction(async (tx) => {
        await tx
            .update(lodgeItem)
            .set(data)
            .where(and(activeRow(organizationId), eq(lodgeItem.id, itemId)))

        const newActivity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "itemUpdated",
            title: `Updated ${data.name} details`,
        }
        await tx
            .insert(recentActivity)
            .values(newActivity)

        await createNotification(tx, organizationId, {
            type: "items",
            message: `${data.name} details updated by ${userName}`,
            href: "/items",
        }, userId)

    })
}

export const deleteItemAction = async (itemId: string, organizationId: string, userId: string, userName: string) => {
    await db.transaction(async (tx) => {
        const [itemRow] = await tx
            .update(lodgeItem)
            .set({ deletedAt: new Date() })
            .where(
                and(
                    eq(lodgeItem.organizationId, organizationId),
                    eq(lodgeItem.id, itemId),
                    isNull(lodgeItem.deletedAt)
                )
            )
            .returning({ name: lodgeItem.name })

        if (!itemRow) throw new Error("Failed to delete item")

        const newActivity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "itemDeleted",
            title: `Deleted ${itemRow.name}`,
        }
        await tx
            .insert(recentActivity)
            .values(newActivity)

        await createNotification(tx, organizationId, {
            type: "items",
            message: `${itemRow.name} deleted by ${userName}`,
            href: "/items",
        }, userId)

    })
}

export const markLodgeItemReplaced = async (itemId: string, organizationId: string, userId: string, userName: string) => {
    await db.transaction(async (tx) => {
        const [itemRow] = await tx
            .update(lodgeItem)
            .set({ lastReplacedAt: new Date() })
            .where(
                and(
                    activeRow(organizationId),
                    eq(lodgeItem.id, itemId),
                    sql`${lodgeItem.replaceEveryDays} IS NOT NULL`,
                ),
            )
            .returning({ name: lodgeItem.name })

        if (!itemRow) throw new Error("Failed to update item")

        const newActivity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "itemUpdated",
            title: `${itemRow.name} successfully replaced`,
        }
        await tx
            .insert(recentActivity)
            .values(newActivity)

        await createNotification(tx, organizationId, {
            type: "items",
            message: `${itemRow.name} marked replaced by ${userName}`,
            href: "/items",
        }, userId)
    })
}

export const restockLodgeItemAction = async (data: { itemId: string, quantity: number, unitCost: number, date: string }, organizationId: string, userId: string, userName: string) => {
    await db.transaction(async (tx) => {
        if (!data.itemId) throw new Error("Item is required")
        if (!data.quantity || data.quantity <= 0) throw new Error("Quantity must be greater than zero")
        if (!data.unitCost || data.unitCost <= 0) throw new Error("Cost per unit must be greater than zero")

        const [itemRow] = await tx
            .update(lodgeItem)
            .set({
                units: sql`${lodgeItem.units} + ${data.quantity}`,
                // Restocking ends the current low-stock episode. Clearing this means
                // the next dip reminds straight away instead of serving out the
                // cooldown left over from the previous episode.
                lastRemindedAt: null,
            })
            .where(and(activeRow(organizationId), eq(lodgeItem.id, data.itemId)))
            .returning({ name: lodgeItem.name })

        if (!itemRow) throw new Error("Item not found")

        // No supplier on lodge items, so the expense is recorded without one.
        await tx
            .insert(expense)
            .values({
                organizationId,
                type: "purchase",
                date: new Date(data.date),
                amount: data.unitCost * data.quantity,
                description: `Restock of ${itemRow.name} (${data.quantity} units)`,
                createdBy: userId,
            })

        const newActivity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "itemUpdated",
            title: `Restocked ${itemRow.name} (+${data.quantity})`,
        }
        await tx
            .insert(recentActivity)
            .values(newActivity)

        await createNotification(tx, organizationId, {
            type: "items",
            message: `${itemRow.name} restocked by ${userName}`,
            href: "/items",
        }, userId)
    })
}

export const getItemsNeedingReminder = async () => {
    return db
        .select({
            id: lodgeItem.id,
            organizationId: lodgeItem.organizationId,
            name: lodgeItem.name,
            units: lodgeItem.units,
            reorderThreshold: lodgeItem.reorderThreshold,
            lastRemindedAt: lodgeItem.lastRemindedAt,
            isLowStock,
            isDueSoon,
            nextDueAt,
        })
        .from(lodgeItem)
        .where(and(isNull(lodgeItem.deletedAt), or(isLowStock, isDueSoon), isOffCooldown))
        .orderBy(asc(lodgeItem.organizationId), asc(sql`lower(${lodgeItem.name})`));
}

export const markReminded = async (ids: string[]) => {
    if (ids.length === 0) return;
    // inArray, not sql`= ANY(${ids})` — the latter binds the array as one scalar param
    // ("id = ANY(($3))") and the query throws.
    await db
        .update(lodgeItem)
        .set({ lastRemindedAt: new Date() })
        .where(inArray(lodgeItem.id, ids));
}