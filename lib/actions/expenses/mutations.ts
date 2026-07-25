'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {createExpenseAction, deleteExpenseAction, updateExpenseAction, importExpenses, type ImportExpenseRow, type ExpenseImportResult} from "@/lib/dal/expenses";
import {ExpensesValues} from "@/app/(root)/(hardware)/expenses/_components/expense-form";
import {ExpenseImportRowSchema, type ExpenseImportRow} from "@/lib/import/expense-import";
import z from "zod";
import {Roles} from "@/types/utils";
import {emptyStringToNull} from "@/lib/utils";

// The client validates before calling, but a Server Function is a public
// endpoint: it must not trust that the payload passed through the form.
const ImportPayloadSchema = z.array(ExpenseImportRowSchema).min(1).max(1000);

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

    const payload = {...updatedData, employeeId: emptyStringToNull(data.employeeId), date: new Date(data.date)}

    try {
        return await updateExpenseAction(id, organizationId, payload, userId, userName, orgType)
    } catch (error: any) {
        console.error("Error updating expense:", error.message)
        throw error
    }
}

export const importExpenseRows = async (rows: ExpenseImportRow[], orgType: string, role: Roles): Promise<ExpenseImportResult> => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const parsed = ImportPayloadSchema.safeParse(rows)
    if (!parsed.success) throw new Error("The uploaded data was not in the expected format.")

    const payload: ImportExpenseRow[] = parsed.data.map((row) => ({
        date: new Date(row.date),
        type: row.type,
        receiver: row.receiver,
        amount: row.amount,
        description: row.description,
    }))

    return importExpenses(payload, organizationId, userId, session.user.name, orgType)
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