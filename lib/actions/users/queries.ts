"use server"

import {apiAuthentication} from "@/lib/server/api-authentication";
import { headers } from "next/headers";
import {findAccountCredentials, findUserPasskeys, listUserInvitationsAction} from "@/lib/dal/users";
import {auth} from "@/lib/auth/auth";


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

export const listUserInvitations = async () => {
    const session = await auth.api.getSession({ headers: await headers() });
    const email = session?.user.email

    if (!email) throw new Error("User email is required")

    try {
        return listUserInvitationsAction(email)
    } catch (error) {
        throw error
    }
}