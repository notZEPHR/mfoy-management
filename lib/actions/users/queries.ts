"use server"

import {apiAuthentication} from "@/lib/server/api-authentication";
import { headers } from "next/headers";
import {findAccountCredentials, findUserPasskeys} from "@/lib/dal/users";


export const getUserPasskeys = async () => {
    await apiAuthentication()
    const passkeys = await findUserPasskeys(await headers())
    return passkeys ?? []
}

export const getPasswordLastChanged = async () => {
    const { userId } = await apiAuthentication()
    const result = await findAccountCredentials(userId)
    return result?.updatedAt ?? null
}