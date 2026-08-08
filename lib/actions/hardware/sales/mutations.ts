'use server'

import {requirePermission} from "@/lib/permissions/resolve";
import {addSalesAction, updateSalesAction, importSales, type ImportSaleInput, type SalesImportResult} from "@/lib/dal/hardware/sales";
import {SalesValues} from "@/app/(root)/(hardware)/sales/_components/sales-form";
import {SalesImportRowSchema, type SalesImportRow} from "@/lib/import/sales-import";
import z from "zod";
import {SaleResult} from "@/types/utils";

// A Server Function is a public endpoint: re-validate rather than trust that the
// payload ever passed through the preview.
const ImportPayloadSchema = z.array(SalesImportRowSchema).min(1).max(1000);


export const addSale = async (data: SalesValues): Promise<SaleResult> => {
    const {organizationId, userId, userName} = await requirePermission("sales", "create")

    const {date, product: inventoryItemId, total, ...rest} = data
    const payload = {date: new Date(date), inventoryItemId, total: total ?? 0, ...rest }

    return addSalesAction(payload, organizationId, userId, userName)
}

export const updateSale = async (data: SalesValues): Promise<SaleResult> => {
    const {organizationId, userId, userName} = await requirePermission("sales", "edit")

    if (!data.id) throw new Error("Sale ID is required")

    const {id, date, product: inventoryItemId, total, ...rest} = data
    const payload = {date: new Date(date), inventoryItemId, total: total ?? 0, ...rest }

    return updateSalesAction(id, organizationId, payload, userId, userName)
}

export const importSaleRows = async (rows: SalesImportRow[]): Promise<SalesImportResult> => {
    const {organizationId, userId, userName} = await requirePermission("sales", "create")

    const parsed = ImportPayloadSchema.safeParse(rows)
    if (!parsed.success) throw new Error("The uploaded data was not in the expected format.")

    const payload: ImportSaleInput[] = parsed.data.map((row) => ({
        date: new Date(row.date),
        product: row.product,
        quantity: row.quantity,
        status: row.status,
    }))

    return importSales(payload, organizationId, userId, userName)
}