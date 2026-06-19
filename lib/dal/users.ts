import {db} from "@/drizzle";
import {and, eq } from "drizzle-orm";
import {account} from "@/drizzle/schema/auth-schema";
import {auth} from "@/lib/auth/auth";

export const findAccountCredentials = async (userId: string) => {
    return db.query.account.findFirst({
        where: and(
            eq(account.userId, userId),
            eq(account.providerId, "credential")
        ),
        columns: { updatedAt: true }
    })
}

export const findUserPasskeys = async (headers: Headers) => {
    return auth.api.listPasskeys({
        headers
    })
}