import {db} from "@/drizzle";
import {and, eq, desc } from "drizzle-orm";
import {account, invitation, organization, user} from "@/drizzle/schema/auth-schema";
import {auth} from "@/lib/auth/auth";
import {staff} from "@/drizzle/schema/staff-schema";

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

export const getInvitationDetails = async (invitationId: string) => {
    const [row] = await db
        .select({
            role: invitation.role,
            expiresAt: invitation.expiresAt,
            status: invitation.status,
            email: invitation.email,
            organizationId: organization.id,
            organizationName: organization.name,
            staffName: staff.name,
            staffPhone: staff.phone,
            staffPosition: staff.position,
        })
        .from(invitation)
        .leftJoin(organization, eq(organization.id, invitation.organizationId))
        .leftJoin(
            staff,
            and(
                eq(staff.email, invitation.email),
                eq(staff.organizationId, invitation.organizationId),
            )
        )
        .where(eq(invitation.id, invitationId))

    return row
}

export const listUserInvitationsAction = (email: string) => {
    return db
        .select({
            id: invitation.id,
            role: invitation.role,
            status: invitation.status,
            expiresAt: invitation.expiresAt,
            organizationName: organization.name,
            inviterName: user.name,
        })
        .from(invitation)
        .leftJoin(organization, eq(invitation.organizationId, organization.id))
        .leftJoin(user, eq(invitation.inviterId, user.id))
        .where(
            and(
                eq(invitation.email, email),
                eq(invitation.status, "pending"),
            ),
        )
        .orderBy(desc(invitation.expiresAt));
}