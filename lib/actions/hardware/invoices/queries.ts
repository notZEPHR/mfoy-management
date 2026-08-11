'use server'

import {requirePermission} from "@/lib/permissions/resolve";
import {getInvoiceSettings, listPaymentAccounts} from "@/lib/dal/invoice-settings";
import {listInvoices, getInvoiceDocument} from "@/lib/dal/hardware/invoices";

export const listInvoicesAction = async () => {
    const {organizationId} = await requirePermission("invoices", "view")
    return listInvoices(organizationId)
}

export const getInvoiceAction = async (id: string) => {
    const {organizationId} = await requirePermission("invoices", "view")
    return getInvoiceDocument(id, organizationId)
}

/**
 * The defaults an invoice form needs: the payment accounts to choose from and the
 * default VAT rate / notes. Gated by `invoices.create` (not `settings.view`) so a
 * salesperson can raise an invoice without access to Settings.
 */
export const getInvoiceDraftDefaults = async () => {
    const {organizationId} = await requirePermission("invoices", "create")

    const [accounts, settings] = await Promise.all([
        listPaymentAccounts(organizationId),
        getInvoiceSettings(organizationId),
    ])

    return {
        accounts: accounts.map((a) => ({
            id: a.id,
            type: a.type,
            label: a.label,
            number: a.number,
            accountName: a.accountName,
            showByDefault: a.showByDefault,
        })),
        defaultTaxRate: settings?.defaultTaxRate ?? 18,
        defaultNotes: settings?.defaultNotes ?? "",
    }
}
