import {db} from "@/drizzle";
import {recentActivity} from "@/drizzle/schema/recent-activity-schema";
import {Expense} from "@/types/utils";
import {expense} from "@/drizzle/schema/expense-schema";
import { and, eq, isNull } from "drizzle-orm";
import {createNotification} from "@/lib/dal/user-notifications";

type QueryExpense = Expense;
type MutateExpense = typeof expense.$inferInsert;
type NewActivity = typeof recentActivity.$inferInsert;

export const createExpenseAction = async (data: Omit<MutateExpense, "organizationId" | "createdBy">, organizationId: string, userId: string, userName: string, orgType: string) => {
    await db.transaction(async (tx) => {
        const [expenseRow] = await tx
            .insert(expense)
            .values({...data, organizationId, createdBy: userId})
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

export const getExpenseAction = async (organizationId: string): Promise<QueryExpense[]> => {
    return db
        .select()
        .from(expense)
        .where(
            and(
                eq(expense.organizationId, organizationId),
                isNull(expense.deletedAt)
            )
        )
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