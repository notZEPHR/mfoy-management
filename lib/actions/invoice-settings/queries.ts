'use server'

import {requirePermission} from "@/lib/permissions/resolve";
import {getInvoiceSettings, listPaymentAccounts} from "@/lib/dal/invoice-settings";

export const getInvoiceSettingsAction = async () => {
    const {organizationId} = await requirePermission("settings", "view")
    return getInvoiceSettings(organizationId)
}

export const listPaymentAccountsAction = async () => {
    const {organizationId} = await requirePermission("settings", "view")
    return listPaymentAccounts(organizationId)
}
