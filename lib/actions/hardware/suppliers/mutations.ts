'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {createSupplier, deleteSupplierAction, updateSupplierAction, importSuppliers, type ImportSupplierRow, type SupplierImportResult} from "@/lib/dal/hardware/suppliers";
import {supplier} from "@/drizzle/schema/supplier-schema";
import {SupplierImportRowSchema, type SupplierImportRow} from "@/lib/import/supplier-import";
import {toLocalPhone} from "@/lib/utils";
import z from "zod";
import {Roles} from "@/types/utils";

type MutateSupplier = typeof supplier.$inferInsert;

// The client validates before calling, but a Server Function is a public
// endpoint: it must not trust that the payload ever passed through the form.
const ImportPayloadSchema = z.array(SupplierImportRowSchema).min(1).max(1000);

// Stores phone in the same local 0XXXXXXXXX form the import produces, so numbers
// look identical however they were entered. A blank is null, and anything the
// client's refine somehow let through resolves to null rather than being stored raw.
const normalizeSupplierPhone = (phone: string | null | undefined): string | null =>
    phone && phone.trim() !== "" ? toLocalPhone(phone) : null

export const addSupplier = async (data: Omit<MutateSupplier, "id" | "organizationId">, role: Roles) => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const userName = session.user.name

    const payload = {...data, phone: normalizeSupplierPhone(data.phone)}

    try {
        return await createSupplier(payload, organizationId, userId, userName)
    } catch (error) {
        console.error("Error adding supplier:", error)
        throw error
    }
}

export const updateSupplier = async (data: Omit<MutateSupplier, "organizationId">, role: Roles) => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const userName = session.user.name

    if (!data.id) throw new Error("Supplier ID is required")

    const {id, ...rest} = data
    const payload = {...rest, phone: normalizeSupplierPhone(rest.phone)}

    try {
        return await updateSupplierAction(id, organizationId, payload, userId, userName)
    } catch (error) {
        console.error("Error updating supplier:", error)
        throw error
    }
}

export const removeSupplier = async (supplierId: string, role: Roles) => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const userName = session.user.name

    try {
        return await deleteSupplierAction(supplierId, organizationId, userId, userName)
    } catch (error) {
        console.error("Error removing supplier:", error)
        throw error
    }
}

export const importSupplierRows = async (rows: SupplierImportRow[], role: Roles): Promise<SupplierImportResult> => {
    const {organizationId, session, userId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    const parsed = ImportPayloadSchema.safeParse(rows)
    if (!parsed.success) throw new Error("The uploaded data was not in the expected format.")

    const payload: ImportSupplierRow[] = parsed.data.map((row) => ({
        name: row.name,
        contact: row.contact,
        phone: row.phone,
        email: row.email,
        region: row.region,
        country: row.country,
        status: row.status,
    }))

    return importSuppliers(payload, organizationId, userId, session.user.name)
}