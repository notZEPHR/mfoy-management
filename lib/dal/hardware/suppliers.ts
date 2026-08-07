import {db} from "@/drizzle";
import {supplier} from "@/drizzle/schema/supplier-schema";
import {recentActivity} from "@/drizzle/schema/recent-activity-schema";
import {createNotification} from "@/lib/dal/user-notifications";
import {Supplier} from "@/types/utils";
import {eq, and, isNull, sql, inArray } from "drizzle-orm";
import {expense} from "@/drizzle/schema/expense-schema";
import {buildChanges, snapshot} from "@/lib/audit";

type QuerySupplier = Supplier
type MutateSupplier = typeof supplier.$inferInsert;
type NewActivity = typeof recentActivity.$inferInsert;

const SUPPLIER_FIELDS = ["name", "contact", "email", "phone", "region", "country", "status"] as const

export type ImportSupplierRow = Omit<MutateSupplier, "id" | "organizationId" | "createdBy" | "createdAt" | "updatedAt" | "deletedAt">

export type SupplierImportResult =
    | { ok: true; inserted: number }
    | { ok: false; reason: "duplicate-emails"; emails: string[] }

export const createSupplier = async (data: Omit<MutateSupplier, "id" | "organizationId" | "createdBy">, organizationId: string, userId: string, userName: string) => {
    await db.transaction(async (tx) => {
        const [supplierRow] = await tx
            .insert(supplier)
            .values({...data, organizationId, createdBy: userId})
            .returning({ id: supplier.id })

        const newActivity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "supplierCreated",
            title: `Added ${data.name} as a new supplier`,
            metadata: {
                entity: "supplier",
                entityId: supplierRow?.id,
                action: "create",
                label: data.name,
                after: snapshot(data as Record<string, unknown>, [...SUPPLIER_FIELDS]),
            },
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

/**
 * Inserts a validated batch of suppliers atomically: either every row lands or
 * none does, so a rejected import leaves nothing behind and the same file can be
 * fixed and re-uploaded safely.
 */
export const importSuppliers = async (
    rows: ImportSupplierRow[],
    organizationId: string,
    userId: string,
    userName: string,
): Promise<SupplierImportResult> => {
    return db.transaction(async (tx): Promise<SupplierImportResult> => {
        // Email is unique per (organizationId, email). The client already rejects
        // repeats within the file, so this catches the other collision: an email
        // that a live supplier in this org — possibly soft-deleted — already holds.
        // Reported as data rather than thrown, so the reason survives the Server
        // Function boundary React redacts in production.
        const emails = rows.map((row) => row.email).filter((email): email is string => !!email)
        if (emails.length > 0) {
            const existing = await tx
                .select({ email: supplier.email })
                .from(supplier)
                .where(and(eq(supplier.organizationId, organizationId), inArray(supplier.email, emails)))

            if (existing.length > 0) {
                const taken = existing.map((row) => row.email).filter((email): email is string => !!email)
                return { ok: false, reason: "duplicate-emails", emails: taken }
            }
        }

        await tx
            .insert(supplier)
            .values(rows.map((row) => ({ ...row, organizationId, createdBy: userId })))

        const activity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "supplierImported",
            title: `Imported ${rows.length} supplier${rows.length === 1 ? "" : "s"}`,
            metadata: { entity: "supplier", action: "import", count: rows.length },
        }
        await tx.insert(recentActivity).values(activity)

        await createNotification(tx, organizationId, {
            type: "suppliers",
            message: `${rows.length} supplier${rows.length === 1 ? "" : "s"} imported by ${userName}`,
            href: "/suppliers",
        }, userId)

        return { ok: true, inserted: rows.length }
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
        const [before] = await tx
            .select()
            .from(supplier)
            .where(and(eq(supplier.organizationId, organizationId), eq(supplier.id, supplierId)))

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
            metadata: {
                entity: "supplier",
                entityId: supplierId,
                action: "update",
                label: data.name,
                changes: buildChanges(before as Record<string, unknown>, data as Record<string, unknown>, [...SUPPLIER_FIELDS]),
            },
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
            .returning()

        if (!supplierRow) throw new Error("Failed to delete supplier")

        const newActivity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "supplierDeleted",
            title: `Removed ${supplierRow.name} from the organization`,
            metadata: {
                entity: "supplier",
                entityId: supplierId,
                action: "delete",
                label: supplierRow.name,
                before: snapshot(supplierRow as Record<string, unknown>, [...SUPPLIER_FIELDS]),
            },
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