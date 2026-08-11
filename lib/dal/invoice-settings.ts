import {db} from "@/drizzle";
import {invoiceSettings} from "@/drizzle/schema/invoice-settings-schema";
import {paymentAccount} from "@/drizzle/schema/payment-account-schema";
import {and, asc, eq, isNull} from "drizzle-orm";
import type {PaymentAccountType} from "@/lib/invoice";

type SettingsInput = {
    businessAddress: string | null
    businessTin: string | null
    businessEmail: string | null
    defaultTaxRate: number
    defaultNotes: string | null
    invoicePrefix: string
}

type AccountInput = {
    type: PaymentAccountType
    label: string
    accountName: string | null
    number: string
    showByDefault: boolean
}

/** The org's invoice settings row, or null if never saved. */
export const getInvoiceSettings = async (organizationId: string) => {
    const [row] = await db
        .select()
        .from(invoiceSettings)
        .where(eq(invoiceSettings.organizationId, organizationId))
        .limit(1)
    return row ?? null
}

/** Insert or update the single settings row for an org. */
export const upsertInvoiceSettings = async (organizationId: string, data: SettingsInput) => {
    const [row] = await db
        .insert(invoiceSettings)
        .values({organizationId, ...data})
        .onConflictDoUpdate({
            target: invoiceSettings.organizationId,
            set: {...data, updatedAt: new Date()},
        })
        .returning()
    return row
}

/** Active payment accounts for an org, in display order. */
export const listPaymentAccounts = async (organizationId: string) => {
    return db
        .select()
        .from(paymentAccount)
        .where(and(eq(paymentAccount.organizationId, organizationId), isNull(paymentAccount.deletedAt)))
        .orderBy(asc(paymentAccount.sortOrder), asc(paymentAccount.createdAt))
}

export const createPaymentAccount = async (organizationId: string, data: AccountInput) => {
    const [row] = await db
        .insert(paymentAccount)
        .values({organizationId, ...data})
        .returning()
    return row
}

export const updatePaymentAccount = async (id: string, organizationId: string, data: AccountInput) => {
    const [row] = await db
        .update(paymentAccount)
        .set({...data, updatedAt: new Date()})
        .where(and(
            eq(paymentAccount.id, id),
            eq(paymentAccount.organizationId, organizationId),
            isNull(paymentAccount.deletedAt),
        ))
        .returning()
    if (!row) throw new Error("Payment account not found")
    return row
}

export const softDeletePaymentAccount = async (id: string, organizationId: string) => {
    const [row] = await db
        .update(paymentAccount)
        .set({deletedAt: new Date()})
        .where(and(
            eq(paymentAccount.id, id),
            eq(paymentAccount.organizationId, organizationId),
            isNull(paymentAccount.deletedAt),
        ))
        .returning({id: paymentAccount.id})
    if (!row) throw new Error("Payment account not found")
    return row
}
