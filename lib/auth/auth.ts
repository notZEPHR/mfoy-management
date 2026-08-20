import {betterAuth, User} from "better-auth";
import {drizzleAdapter} from "better-auth/adapters/drizzle";
import {db} from "@/drizzle";
import {admin, jwt, organization, twoFactor} from "better-auth/plugins"
import {passkey} from "@better-auth/passkey"
import {sendEmailVerification} from "@/lib/emails/send-email-verification";
import {sendPasswordResetEmail} from "@/lib/emails/send-password-reset";
import {sendPasswordChangedEmail} from "@/lib/emails/send-password-changed-email";
import {invitation, member} from "@/drizzle/schema/auth-schema";
import {desc, eq, and } from "drizzle-orm";
import {sendOrganizationInviteEmail} from "@/lib/emails/send-organization-invite-email";
import {sendWelcomeEmail} from "@/lib/emails/welcome-email";
import {staff} from "@/drizzle/schema/staff-schema";
import {user as userTable} from "@/drizzle/schema/auth-schema";
import {seedRolesForOrg} from "@/lib/dal/roles";

export const auth = betterAuth({
    appName: "Archispace Management",
    emailAndPassword: {
        enabled: true,
        requireEmailVerification: true,
        revokeSessionsOnPasswordReset: true,
        sendResetPassword: async ({user, url}) => {
            await sendPasswordResetEmail({user, url})
        },
        onPasswordReset: async ({user}) => {
            await sendPasswordChangedEmail({user})
        }
    },
    emailVerification: {
        autoSignInAfterVerification: true,
        sendOnSignUp: true,
        sendVerificationEmail: async ({user, url}: { user: User, url: string}) => {
            if (user.emailVerified) return;
            await sendEmailVerification({user, url})
        },
        afterEmailVerification: async (user: User) => {
            await sendWelcomeEmail({ user })
        }
    },
    baseURL: process.env.BETTER_AUTH_URL,
    session: {
        expiresIn: 60 * 60,
        updateAge: 5 * 60,
        cookieCache: {
            enabled: true,
            maxAge: 60,
        }
    },
    user: {
        changeEmail: {
            enabled: true,
        },
        additionalFields: {
            phone: {
                type: "string",
                required: false,
            }
        },
        deleteUser: {
            enabled: true,
        }
    },
    database: drizzleAdapter(db, {
        provider: "pg"
    }),
    databaseHooks: {
        session: {
            create: {
                before: async userSession => {
                    const membership = await db.query.member.findFirst({
                        where: eq(member.userId, userSession.userId),
                        orderBy: desc(member.createdAt),
                        columns: {organizationId: true}
                    })

                    return {
                        data: {...userSession, activeOrganizationId: membership?.organizationId},
                    }
                }
            }
        },
        user: {
            create: {
                before: async (user) => {
                    const [pendingInvite] = await db
                        .select({ id: invitation.id })
                        .from(invitation)
                        .where(
                            and(
                                eq(invitation.email, user.email.toLowerCase()),
                                eq(invitation.status, "pending")
                            )
                        )
                        .limit(1)

                    if (pendingInvite) {
                        return { data: { ...user, emailVerified: true } };
                    }
                    return { data: user }
                }
            }
        }
    },
    plugins: [
        organization({
            schema: {
                organization: {
                    additionalFields: {
                        type: {
                            type: "string",
                            input: true,
                            required: true
                        }
                    }
                }
            },
            requireEmailVerificationOnInvitation: false,
            cancelPendingInvitationsOnReInvite: true,
            sendInvitationEmail: async (data) => {
                await sendOrganizationInviteEmail({
                    email: data.email,
                    organization: data.organization,
                    inviter: data.inviter.user,
                    invitation: data.invitation,
                })
            },
            organizationHooks: {
                // Every new organization gets its three system roles seeded with
                // the baseline presets, so the Roles page and permission checks
                // have something to resolve against from day one.
                afterCreateOrganization: async ({ organization }) => {
                    try {
                        await seedRolesForOrg(organization.id)
                    } catch (error) {
                        console.error("Failed to seed roles for new organization:", error)
                    }
                },
                afterAcceptInvitation: async ({ invitation, user }) => {
                    const email = invitation.email;
                    const organizationId = invitation.organizationId;

                    const [staffRow] = await db
                        .select({ id: staff.id, image: staff.image })
                        .from(staff)
                        .where(
                            and(
                                eq(staff.email, email),
                                eq(staff.organizationId, organizationId)
                            )
                        );

                    if (!staffRow) return;

                    await db.transaction(async (tx) => {
                        await tx
                            .update(staff)
                            .set({ userId: user.id })
                            .where(eq(staff.id, staffRow.id))

                        if (staffRow.image && !user.image) {
                            await tx
                                .update(userTable)
                                .set({ image: staffRow.image })
                                .where(eq(userTable.id, user.id));
                        }

                        await tx
                            .update(userTable)
                            .set({ emailVerified: true })
                            .where(
                                and(
                                    eq(userTable.id, user.id),
                                    eq(userTable.emailVerified, false)
                                )
                            )
                    })
                    try {
                        await sendWelcomeEmail({ user })
                    } catch (error: any) {
                        throw new Error("Welcome email failed:", error)
                    }
                }
            },
        }),
        admin(),
        passkey(),
        twoFactor(),
        jwt(),
    ],
});