import {betterAuth, User} from "better-auth";
import {drizzleAdapter} from "better-auth/adapters/drizzle";
import {db} from "@/drizzle";
import {admin, organization, twoFactor} from "better-auth/plugins"
import {passkey} from "@better-auth/passkey"
import {sendEmailVerification} from "@/lib/emails/send-email-verification";
import {sendPasswordResetEmail} from "@/lib/emails/send-password-reset";
import {sendPasswordChangedEmail} from "@/lib/emails/send-password-changed-email";
import {member} from "@/drizzle/schema/auth-schema";
import {desc, eq } from "drizzle-orm";
import {sendOrganizationInviteEmail} from "@/lib/emails/send-organization-invite-email";
// import {sendWelcomeEmail} from "@/lib/emails/welcome-email";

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
            await sendEmailVerification({user, url})
        },
        // afterEmailVerification: async (user: User) => {
        //     await sendWelcomeEmail({ user })
        // }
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
            sendInvitationEmail: async (data) => {
                await sendOrganizationInviteEmail({
                    email: data.email,
                    organization: data.organization,
                    inviter: data.inviter.user,
                    invitation: data.invitation,
                })
            }
        }),
        admin(),
        passkey(),
        twoFactor(),
    ],
});