import {db} from "@/drizzle";
import {recentActivity} from "@/drizzle/schema/recent-activity-schema";
import {Expense} from "@/types/utils";
import {expense} from "@/drizzle/schema/expense-schema";
import { and, eq, gte, isNull, lt, desc } from "drizzle-orm";
import {createNotification} from "@/lib/dal/user-notifications";
import {supplier} from "@/drizzle/schema/supplier-schema";
import {staff} from "@/drizzle/schema/staff-schema";

type QueryExpense = Expense;
type MutateExpense = typeof expense.$inferInsert;
type NewActivity = typeof recentActivity.$inferInsert;

export const createExpenseAction = async (data: Omit<MutateExpense, "organizationId" | "createdBy">, organizationId: string, userId: string, userName: string, orgType: string) => {
    await db.transaction(async (tx) => {
        const [expenseRow] = await tx
            .insert(expense)
            .values({
                organizationId,
                type: data.type,
                date: data.date,
                receiver: data.receiver || null,
                supplierId: data.supplierId || null,
                employeeId: data.employeeId || null,
                amount: data.amount,
                description: data.description,
                createdBy: userId,
            })
            .returning({ id: expense.id })

        if (!expenseRow) throw new Error("Expense not recorded")

        const newActivity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "expenseCreated",
            title: `Recorded new Expense`,
        }
        await tx
            .insert(recentActivity)
            .values(newActivity)

        await createNotification(tx, organizationId, {
            type: "expenses",
            message: `New Expense recorded by ${userName}`,
            href: orgType === "hardware" ? "/expenses" : "/expenditures",
        }, userId)
    })
}

export const updateExpenseAction = async (expenseId: string, organizationId: string, data: Omit<MutateExpense, "id" | "organizationId">, userId: string, userName: string, orgType: string) => {
    await db.transaction(async (tx) => {
        await tx
            .update(expense)
            .set(data)
            .where(
                and(
                    eq(expense.organizationId, organizationId),
                    eq(expense.id, expenseId)
                )
            )

        const newActivity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "expenseUpdated",
            title: `Updated Expense`,
        }
        await tx
            .insert(recentActivity)
            .values(newActivity)

        await createNotification(tx, organizationId, {
            type: "expenses",
            message: `Expense updated by ${userName}`,
            href: orgType === "hardware" ? "/expenses" : "/expenditures",
        }, userId)
    })
}

export const getExpenseAction = async (organizationId: string, year: number, month: number): Promise<QueryExpense[]> => {
    const startOfMonth = new Date(year, month - 1, 1);
    const startOfNextMonth = new Date(year, month, 1);

    return db
        .select({
            id: expense.id,
            organizationId: expense.organizationId,
            type: expense.type,
            date: expense.date,
            receiver: expense.receiver,
            supplierId: expense.supplierId,
            supplierName: supplier.name,
            employeeId: expense.employeeId,
            employeeName: staff.name,
            amount: expense.amount,
            description: expense.description,
            createdBy: expense.createdBy,
            deletedAt: expense.deletedAt,
            createdAt: expense.createdAt,
            updatedAt: expense.updatedAt,
        })
        .from(expense)
        .leftJoin(supplier, eq(supplier.id, expense.supplierId))
        .leftJoin(staff, eq(staff.id, expense.employeeId))
        .where(
            and(
                eq(expense.organizationId, organizationId),
                isNull(expense.deletedAt),
                gte(expense.date, startOfMonth),
                lt(expense.date, startOfNextMonth),
            )
        )
        .orderBy(desc(expense.date))
}

export const deleteExpenseAction = async (expenseId: string, organizationId: string, userId: string, userName: string) => {
    return await db.transaction(async (tx) => {

        const [expenseRow] = await tx
            .update(expense)
            .set({ deletedAt: new Date()})
            .where(
                and(
                    eq(expense.organizationId, organizationId),
                    eq(expense.id, expenseId),
                    isNull(expense.deletedAt,)
                )
            )
            .returning({ id: expense.id})

        if (!expenseRow) throw new Error("Failed to delete expense")

        const newActivity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "expenseDeleted",
            title: `Deleted Expense`,
        }
        await tx
            .insert(recentActivity)
            .values(newActivity)

        await createNotification(tx, organizationId, {
            type: "expenses",
            message: `Expense deleted by ${userName}`,
        }, userId)
    })
};