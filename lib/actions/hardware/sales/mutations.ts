'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {addSalesAction, updateSalesAction, importSales, type ImportSaleInput, type SalesImportResult} from "@/lib/dal/hardware/sales";
import {SalesValues} from "@/app/(root)/(hardware)/sales/_components/sales-form";
import {SalesImportRowSchema, type SalesImportRow} from "@/lib/import/sales-import";
import z from "zod";
import {Roles, SaleResult} from "@/types/utils";

// A Server Function is a public endpoint: re-validate rather than trust that the
// payload ever passed through the preview.
const ImportPayloadSchema = z.array(SalesImportRowSchema).min(1).max(1000);


export const addSale = async (data: SalesValues, role: Roles): Promise<SaleResult> => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const userName = session.user.name

    const {date, product: inventoryItemId, total, ...rest} = data
    const payload = {date: new Date(date), inventoryItemId, total: total ?? 0, ...rest }

    return addSalesAction(payload, organizationId, userId, userName)
}

export const updateSale = async (data: SalesValues, role: Roles): Promise<SaleResult> => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const userName = session.user.name

    if (!data.id) throw new Error("Sale ID is required")

    const {id, date, product: inventoryItemId, total, ...rest} = data
    const payload = {date: new Date(date), inventoryItemId, total: total ?? 0, ...rest }

    return updateSalesAction(id, organizationId, payload, userId, userName)
}

export const importSaleRows = async (rows: SalesImportRow[], role: Roles): Promise<SalesImportResult> => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const parsed = ImportPayloadSchema.safeParse(rows)
    if (!parsed.success) throw new Error("The uploaded data was not in the expected format.")

    const payload: ImportSaleInput[] = parsed.data.map((row) => ({
        date: new Date(row.date),
        product: row.product,
        quantity: row.quantity,
        status: row.status,
    }))

    return importSales(payload, organizationId, userId, session.user.name)
}