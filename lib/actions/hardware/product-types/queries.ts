"use server";

import { apiAuthentication } from "@/lib/server/api-authentication";
import {listProductTypesAction} from "@/lib/dal/hardware/product-types";
import {Roles} from "@/types/utils";

export const listProductTypes = async (role: Roles) => {
    const {organizationId} = await apiAuthentication()

    if (role !== "admin" && role !== "owner") throw new Error("Unauthorized")

    try {
        return listProductTypesAction(organizationId);
    } catch (error) {
        throw error;
    }
}