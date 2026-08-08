"use server";

import {listProductTypesAction} from "@/lib/dal/hardware/product-types";
import {requirePermission} from "@/lib/permissions/resolve";

export const listProductTypes = async () => {
    const {organizationId} = await requirePermission("inventoryTypes", "view")

    try {
        return listProductTypesAction(organizationId);
    } catch (error) {
        throw error;
    }
}
