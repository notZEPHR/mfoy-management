'use server'

import z from "zod";
import {requirePermission} from "@/lib/permissions/resolve";
import {InvoiceSettingsSchema, PaymentAccountSchema} from "@/lib/form-schemas";
import {rawTin} from "@/lib/utils";
import {
    upsertInvoiceSettings,
    createPaymentAccount,
    updatePaymentAccount,
    softDeletePaymentAccount,
} from "@/lib/dal/invoice-settings";

type SettingsValues = z.infer<typeof InvoiceSettingsSchema>
type AccountValues = z.infer<typeof PaymentAccountSchema>

const clean = (v: string | undefined | null) => (v && v.trim() !== "" ? v.trim() : null)

export const saveInvoiceSettings = async (data: SettingsValues) => {
    const {organizationId} = await requirePermission("settings", "edit")

    return upsertInvoiceSettings(organizationId, {
        businessAddress: clean(data.businessAddress),
        businessTin: rawTin(data.businessTin) || null,
        businessEmail: clean(data.businessEmail),
        defaultTaxRate: data.defaultTaxRate,
        defaultNotes: clean(data.defaultNotes),
        invoicePrefix: data.invoicePrefix.trim().toUpperCase(),
    })
}

const normalizeAccount = (data: AccountValues) => ({
    type: data.type,
    label: data.label.trim(),
    accountName: clean(data.accountName),
    number: data.number.trim(),
    showByDefault: data.showByDefault,
})

export const addPaymentAccount = async (data: AccountValues) => {
    const {organizationId} = await requirePermission("settings", "edit")
    return createPaymentAccount(organizationId, normalizeAccount(data))
}

export const editPaymentAccount = async (id: string, data: AccountValues) => {
    const {organizationId} = await requirePermission("settings", "edit")
    return updatePaymentAccount(id, organizationId, normalizeAccount(data))
}

export const removePaymentAccount = async (id: string) => {
    const {organizationId} = await requirePermission("settings", "edit")
    return softDeletePaymentAccount(id, organizationId)
}
