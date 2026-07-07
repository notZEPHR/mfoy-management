'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {createExpenseAction, deleteExpenseAction, updateExpenseAction} from "@/lib/dal/expenses";
import {ExpensesValues} from "@/app/(root)/(hardware)/expenses/_components/expense-form";
import {Roles} from "@/types/utils";

export const addExpense = async (data: ExpensesValues, orgType: string, role: Roles) => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const userName = session.user.name

    const payload = {...data, date: new Date(data.date)}

    try {
        await createExpenseAction(payload, organizationId, userId, userName, orgType)
    } catch (error) {
        console.error("Error creating expense:", error)
        throw error
    }
};

export const updateExpense = async (data: ExpensesValues, orgType: string, role: Roles) => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const userName = session.user.name

    if (!data.id) throw new Error("Expense ID is required")

    const {id, ...updatedData} = data
    const payload = {...updatedData, date: new Date(data.date)}

    try {
        return await updateExpenseAction(id, organizationId, payload, userId, userName, orgType)
    } catch (error) {
        console.error("Error updating expense:", error)
        throw error
    }
}

export const deleteExpense = async (role: Roles, expenseId?: string) => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const userName = session.user.name

    if (!expenseId) throw new Error("Expense ID is required")

    try {
        return await deleteExpenseAction(expenseId, organizationId, userId, userName)
    } catch (error) {
        console.error("Error deleting expense:", error)
        throw error
    }
}