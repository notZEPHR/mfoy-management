"use server";
import { apiAuthentication } from "@/lib/server/api-authentication";
import type { AttributeDef } from "@/drizzle/schema/product-type-schema";
import { and, eq, isNull, count } from "drizzle-orm";
import {inventoryItem} from "@/drizzle/schema/inventory-item-schema";
import {db} from "@/drizzle";
import {
    createProductTypeAction, softDeleteProductTypeAction,
    updateProductTypeAction
} from "@/lib/dal/hardware/product-types";
import {deriveKey} from "@/lib/utils";
import {Roles} from "@/types/utils";

const normalizeAttributes = (raw: Array<Omit<AttributeDef, "key">>): AttributeDef[] => {
    const seen = new Set<string>();
    const out: AttributeDef[] = [];
    for (const a of raw) {
        const key = deriveKey(a.label);
        if (!key || seen.has(key)) continue; // skip blanks and duplicate labels
        seen.add(key);
        out.push({
            key,
            label: a.label.trim(),
            kind: a.kind,
            options: a.kind === "select"
                ? (a.options ?? []).map((o) => o.trim()).filter(Boolean)
                : undefined,
        });
    }
    return out;
}

export const createProductType = async (values: {
    name: string;
    category: string;
    attributes: Array<Omit<AttributeDef, "key">>;
}, role: Roles) => {
    const {organizationId, session} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    return createProductTypeAction({
        organizationId,
        name: values.name.trim(),
        category: values.category,
        attributes: normalizeAttributes(values.attributes),
        createdBy: session.user.id,
    });
}

export const updateProductType = async (values: {
    id: string;
    name: string;
    category: string;
    attributes: Array<Omit<AttributeDef, "key">>;
}, role: Roles) => {
    const {organizationId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    return updateProductTypeAction({
        id: values.id,
        organizationId,
        name: values.name.trim(),
        category: values.category,
        attributes: normalizeAttributes(values.attributes),
    });
}

export const deleteProductType = async (id: string, role: Roles) => {
    const {organizationId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")


    const data = await db
        .select({ value: count() })
        .from(inventoryItem)
        .where(and(
            eq(inventoryItem.typeId, id),
            eq(inventoryItem.organizationId, organizationId),
            isNull(inventoryItem.deletedAt),
        ));

    const itemCount = data[0]?.value ?? 0;

    if (itemCount > 0) {
        throw new Error(
            `This type is used by ${itemCount} item${itemCount > 1 ? "s" : ""}. Reassign or remove them first.`,
        );
    }

    return softDeleteProductTypeAction(id, organizationId);
}