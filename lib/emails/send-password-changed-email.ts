import {sendEmail} from "@/lib/emails/send-email";
import { User } from "better-auth";

export const sendPasswordChangedEmail = async ({ user }: { user: User }) => {
    await sendEmail({
        from: `Archispace <${process.env.POSTMARK_AUTH_EMAIL!}>`,
        to: user.email,
        subject: "Your password has been changed",
        html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #0D1018; padding: 40px 32px; border-radius: 16px;">

            <div style="margin-bottom: 32px;">
                <h1 style="color: #4A6FB5; font-size: 24px; margin: 0; letter-spacing: 1px;">ARCHISPACE</h1>
                <p style="color: #6b7385; font-size: 12px; margin: 4px 0 0 0;">Hotel Management</p>
            </div>

            <h2 style="color: #ffffff; font-size: 20px; margin-bottom: 8px;">Your password was changed</h2>
            <p style="color: #9ca3b8; font-size: 14px; line-height: 1.6; margin-bottom: 32px;">
                Hello ${user.name}, the password for your Archispace account was successfully changed. If you made this change, no further action is needed.
            </p>

            <div style="
                background-color: #2a1a1a;
                border: 1px solid #e5373733;
                border-radius: 12px;
                padding: 20px 24px;
                margin-bottom: 32px;
            ">
                <p style="color: #f87171; font-size: 13px; font-weight: bold; margin: 0 0 6px 0;">⚠ Wasn't you?</p>
                <p style="color: #9ca3b8; font-size: 13px; line-height: 1.6; margin: 0;">
                    If you did not make this change, your account may be compromised. Reset your password immediately using the button below.
                </p>
            </div>

            <div style="text-align: center; margin-bottom: 32px;">
                <a href="${process.env.NEXT_PUBLIC_APP_URL}/forgot-password" style="
                    display: inline-block;
                    background-color: #4A6FB5;
                    color: #ffffff;
                    font-weight: bold;
                    font-size: 14px;
                    padding: 14px 32px;
                    border-radius: 10px;
                    text-decoration: none;
                    letter-spacing: 0.5px;
                ">
                    Reset My Password
                </a>
            </div>

            <p style="color: #6b7385; font-size: 13px; line-height: 1.6;">
                If you recognise this activity, you can safely ignore this email.
            </p>

            <div style="border-top: 1px solid #1f2433; margin-top: 32px; padding-top: 24px;">
                <p style="color: #6b7385; font-size: 12px; margin: 0;">
                    Best regards,<br>
                    <span style="color: #4A6FB5;">Archispace Team</span>
                </p>
            </div>

        </div>
        `,
        text: `Hello ${user.name},\n\nThe password for your Archispace account was successfully changed.\n\nIf you made this change, no further action is needed.\n\nIf you did not make this change, your account may be compromised. Reset your password immediately:\n\n${process.env.NEXT_PUBLIC_APP_URL}/forgot-password\n\nBest regards,\nArchispace Team`,
    });
};