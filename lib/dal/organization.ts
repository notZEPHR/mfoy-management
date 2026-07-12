import {invitation, member, organization, user} from "@/drizzle/schema/auth-schema";
import {and, desc, eq } from "drizzle-orm";
import {db} from "@/drizzle";

export const listOrganizationInvitationsAction = async (organizationId: string) => {
    return db
        .select({
            id: invitation.id,
            email: invitation.email,
            role: invitation.role,
            status: invitation.status,
            expiresAt: invitation.expiresAt,
            inviterName: user.name,
        })
        .from(invitation)
        .leftJoin(user, eq(invitation.inviterId, user.id))
        .where(
            and(
                eq(invitation.organizationId, organizationId),
                eq(invitation.status, "pending"),
            ),
        )
        .orderBy(desc(invitation.expiresAt));
}

export const getOrgOwner = async (organizationId: string) => {
    const [owner] = await db
        .select({
            userId: user.id,
            name: user.name,
            phoneNumber: user.phone,
            organizationName: organization.name,
        })
        .from(member)
        .innerJoin(user, eq(member.userId, user.id))
        .innerJoin(organization, eq(member.organizationId, organization.id))
        .where(
            and(
                eq(member.organizationId, organizationId),
                eq(member.role, "owner"),
            ),
        )
        .limit(1)

    return owner ?? null
}

export const checkOrganizationSlugAction = async (slug: string): Promise<{ available: boolean }> => {
    if (!slug) return { available: false }

    const [existing] = await db
        .select({ id: organization.id })
        .from(organization)
        .where(eq(organization.slug, slug))
        .limit(1)

    return { available: !existing }
}