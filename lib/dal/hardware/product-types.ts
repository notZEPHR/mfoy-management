import { productType, type AttributeDef } from "@/drizzle/schema/product-type-schema";
import { and, eq, isNull, asc, sql } from "drizzle-orm";
import {db} from "@/drizzle";
import {inventoryItem} from "@/drizzle/schema/inventory-item-schema";

export const listProductTypesAction = async (organizationId: string) => {
    return db
        .select({
            id: productType.id,
            name: productType.name,
            category: productType.category,
            attributes: productType.attributes,
            itemCount: sql<number>`count(${inventoryItem.id})`.mapWith(Number),
        })
        .from(productType)
        .leftJoin(
            inventoryItem,
            and(
                eq(inventoryItem.typeId, productType.id),
                isNull(inventoryItem.deletedAt),
            ),
        )
        .where(and(
            eq(productType.organizationId, organizationId),
            isNull(productType.deletedAt),
        ))
        .groupBy(productType.id)
        .orderBy(asc(productType.name));
}

export const createProductTypeAction = async (input: {
    organizationId: string;
    name: string;
    category: string;
    attributes: AttributeDef[];
    createdBy?: string;
}) => {
    const [row] = await db
        .insert(productType)
        .values({
            organizationId: input.organizationId,
            name: input.name,
            category: input.category as any,
            attributes: input.attributes,
            createdBy: input.createdBy ?? null,
        })
        .returning();
    return row;
}

export const updateProductTypeAction = async (input: {
    id: string;
    organizationId: string;
    name: string;
    category: string;
    attributes: AttributeDef[];
}) => {
    const [row] = await db
        .update(productType)
        .set({
            name: input.name,
            category: input.category as any,
            attributes: input.attributes,
        })
        .where(and(
            eq(productType.id, input.id),
            eq(productType.organizationId, input.organizationId),
        ))
        .returning();
    return row;
}

export const softDeleteProductTypeAction = async (id: string, organizationId: string) => {
    const [row] = await db
        .update(productType)
        .set({ deletedAt: new Date() })
        .where(and(
            eq(productType.id, id),
            eq(productType.organizationId, organizationId),
        ))
        .returning();
    return row;
}