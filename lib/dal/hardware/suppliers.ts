import {db} from "@/drizzle";
import {supplier} from "@/drizzle/schema/supplier-schema";
import {recentActivity} from "@/drizzle/schema/recent-activity-schema";
import {createNotification} from "@/lib/dal/user-notifications";
import {Supplier} from "@/types/utils";
import {eq, and, isNull, sql } from "drizzle-orm";
import {expense} from "@/drizzle/schema/expense-schema";

type QuerySupplier = Supplier
type MutateSupplier = typeof supplier.$inferInsert;
type NewActivity = typeof recentActivity.$inferInsert;

export const createSupplier = async (data: Omit<MutateSupplier, "id" | "organizationId" | "createdBy">, organizationId: string, userId: string, userName: string) => {
    await db.transaction(async (tx) => {
        await tx
            .insert(supplier)
            .values({...data, organizationId, createdBy: userId})

        const newActivity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "supplierCreated",
            title: `Added ${data.name} as a new supplier`,
        }
        await tx
            .insert(recentActivity)
            .values(newActivity)

        await createNotification(tx, organizationId, {
            type: "suppliers",
            message: `${data.name} added as a supplier by ${userName}`,
            href: "/suppliers",
        }, userId)
    })
};

export const getSupplierAction = async (organizationId: string): Promise<QuerySupplier[]> => {
    return db
        .select({
            id: supplier.id,
            organizationId: supplier.organizationId,
            name: supplier.name,
            contact: supplier.contact,
            email: supplier.email,
            phone: supplier.phone,
            region: supplier.region,
            country: supplier.country,
            status: supplier.status,
            createdBy: supplier.createdBy,
            deletedAt: supplier.deletedAt,
            createdAt: supplier.createdAt,
            updatedAt: supplier.updatedAt,
            totalPurchased: sql<number>`coalesce(sum(${expense.amount}), 0)`.mapWith(Number),
        })
        .from(supplier)
        .leftJoin(
            expense,
            and(
                eq(expense.supplierId, supplier.id),
                eq(expense.type, "purchase"),
                isNull(expense.deletedAt)
            )
        )
        .where(
            and(
                eq(supplier.organizationId, organizationId),
                isNull(supplier.deletedAt)
            )
        )
        .groupBy(supplier.id)
}

export const updateSupplierAction = async (supplierId: string, organizationId: string, data: Omit<MutateSupplier, "id" | "organizationId" | "createdBy">, userId: string, userName: string) => {
    await db.transaction(async (tx) => {
        await tx
            .update(supplier)
            .set(data)
            .where(
                and(
                    eq(supplier.organizationId, organizationId),
                    eq(supplier.id, supplierId)
                )
            )

        const newActivity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "supplierUpdated",
            title: `Updated ${data.name} details`,
        }
        await tx
            .insert(recentActivity)
            .values(newActivity)

        await createNotification(tx, organizationId, {
            type: "suppliers",
            message: `Supplier ${data.name} details updated by ${userName}`,
            href: "/suppliers",
        }, userId)
    })
}

export const deleteSupplierAction = async (supplierId: string, organizationId: string, userId: string, userName: string) => {
    await db.transaction(async (tx) => {
        const [supplierRow] = await tx
            .update(supplier)
            .set({ deletedAt: new Date() })
            .where(
                and(
                    eq(supplier.organizationId, organizationId),
                    eq(supplier.id, supplierId)
                )
            )
            .returning({ name: supplier.name })

        if (!supplierRow) throw new Error("Failed to delete supplier")

        const newActivity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "supplierDeleted",
            title: `Removed ${supplierRow.name} from the organization`,
        }
        await tx
            .insert(recentActivity)
            .values(newActivity)

        await createNotification(tx, organizationId, {
            type: "suppliers",
            message: `Supplier ${supplierRow.name} removed from the organization by ${userName}`,
            href: "/suppliers",
        }, userId)
    })
}