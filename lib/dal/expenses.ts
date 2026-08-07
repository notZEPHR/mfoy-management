import {db} from "@/drizzle";
import {recentActivity} from "@/drizzle/schema/recent-activity-schema";
import {Expense} from "@/types/utils";
import {expense} from "@/drizzle/schema/expense-schema";
import { and, eq, gte, isNull, lt, desc } from "drizzle-orm";
import {createNotification} from "@/lib/dal/user-notifications";
import {supplier} from "@/drizzle/schema/supplier-schema";
import {staff} from "@/drizzle/schema/staff-schema";
import {buildChanges, snapshot} from "@/lib/audit";

type QueryExpense = Expense;
type MutateExpense = typeof expense.$inferInsert;
type NewActivity = typeof recentActivity.$inferInsert;

// Business fields tracked in the audit trail for an expense (audit/system
// columns like id, timestamps and createdBy are deliberately excluded).
const EXPENSE_FIELDS = ["type", "date", "receiver", "supplierId", "employeeId", "amount", "description"] as const

/** One import row after the client's checks: receiver is raw, staff unresolved. */
export type ImportExpenseRow = {
    date: Date
    type: "expense" | "salary"
    receiver: string | null
    amount: number
    description: string | null
}

export type ExpenseImportResult =
    | { ok: true; inserted: number }
    | { ok: false; reason: "unknown-staff"; names: string[] }
    | { ok: false; reason: "ambiguous-staff"; names: string[] }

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
            metadata: {
                entity: "expense",
                entityId: expenseRow.id,
                action: "create",
                after: snapshot(data as Record<string, unknown>, [...EXPENSE_FIELDS]),
            },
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

/**
 * Inserts a validated batch of expenses atomically. Salary rows have their
 * Receiver re-resolved to an employeeId against live staff here — the client's
 * resolution is only a preview — so a staff member renamed or removed between
 * preview and submit is caught rather than silently mis-linked. Either every row
 * lands or none does, so a rejected import can be fixed and re-uploaded safely.
 */
export const importExpenses = async (
    rows: ImportExpenseRow[],
    organizationId: string,
    userId: string,
    userName: string,
    orgType: string,
): Promise<ExpenseImportResult> => {
    return db.transaction(async (tx): Promise<ExpenseImportResult> => {
        // Build a name -> ids map over this org's live staff, once.
        const members = await tx
            .select({ id: staff.id, name: staff.name })
            .from(staff)
            .where(and(eq(staff.organizationId, organizationId), isNull(staff.deletedAt)))

        const staffByName = new Map<string, string[]>()
        members.forEach((member) => {
            const key = member.name.trim().toLowerCase()
            staffByName.set(key, [...(staffByName.get(key) ?? []), member.id])
        })

        const unknown = new Set<string>()
        const ambiguous = new Set<string>()
        const resolvedEmployeeId = new Map<number, string>()

        rows.forEach((row, i) => {
            if (row.type !== "salary") return
            const name = (row.receiver ?? "").trim()
            const ids = staffByName.get(name.toLowerCase()) ?? []
            if (ids.length === 0) unknown.add(name)
            else if (ids.length > 1) ambiguous.add(name)
            else resolvedEmployeeId.set(i, ids[0]!)
        })

        // Reported as data, not thrown, so the reason survives the Server Function
        // boundary React redacts in production. Unknown is reported before ambiguous.
        if (unknown.size > 0) return { ok: false, reason: "unknown-staff", names: [...unknown] }
        if (ambiguous.size > 0) return { ok: false, reason: "ambiguous-staff", names: [...ambiguous] }

        await tx.insert(expense).values(
            rows.map((row, i) => ({
                organizationId,
                type: row.type,
                date: row.date,
                // A salary's recipient is the linked staff row, not free text; an
                // expense's is the text the user typed.
                receiver: row.type === "salary" ? null : row.receiver,
                supplierId: null,
                employeeId: row.type === "salary" ? resolvedEmployeeId.get(i)! : null,
                amount: row.amount,
                description: row.description,
                createdBy: userId,
            }))
        )

        const activity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "expenseImported",
            title: `Imported ${rows.length} expense${rows.length === 1 ? "" : "s"}`,
            metadata: { entity: "expense", action: "import", count: rows.length },
        }
        await tx.insert(recentActivity).values(activity)

        await createNotification(tx, organizationId, {
            type: "expenses",
            message: `${rows.length} expense${rows.length === 1 ? "" : "s"} imported by ${userName}`,
            href: orgType === "hardware" ? "/expenses" : "/expenditures",
        }, userId)

        return { ok: true, inserted: rows.length }
    })
}

export const updateExpenseAction = async (expenseId: string, organizationId: string, data: Omit<MutateExpense, "id" | "organizationId">, userId: string, userName: string, orgType: string) => {
    await db.transaction(async (tx) => {
        // Snapshot the row before the write so the audit trail can show exactly
        // which fields the edit moved.
        const [before] = await tx
            .select()
            .from(expense)
            .where(and(eq(expense.organizationId, organizationId), eq(expense.id, expenseId)))

        const [result] = await tx
            .update(expense)
            .set(data)
            .where(
                and(
                    eq(expense.organizationId, organizationId),
                    eq(expense.id, expenseId)
                )
            )
            .returning({ id: expense.id })

        if (!result) {
            throw new Error('Something went wrong')
        }

        const newActivity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "expenseUpdated",
            title: `Updated Expense`,
            metadata: {
                entity: "expense",
                entityId: expenseId,
                action: "update",
                changes: buildChanges(before as Record<string, unknown>, data as Record<string, unknown>, [...EXPENSE_FIELDS]),
            },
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
            .returning()

        if (!expenseRow) throw new Error("Failed to delete expense")

        const newActivity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "expenseDeleted",
            title: `Deleted Expense`,
            metadata: {
                entity: "expense",
                entityId: expenseId,
                action: "delete",
                before: snapshot(expenseRow as Record<string, unknown>, [...EXPENSE_FIELDS]),
            },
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