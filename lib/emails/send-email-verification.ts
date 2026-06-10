import {sendEmail} from "./send-email";
import {User} from "better-auth";

interface EmailVerificationData {
    user: User;
    url: string;
}

export const sendEmailVerification = async ({ user, url }: EmailVerificationData) => {
    await sendEmail({
        from: process.env.POSTMARK_AUTH_EMAIL!,
        to: user.email,
        subject: "Verify your email address",
        html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #1A1815; padding: 40px 32px; border-radius: 16px;">
            
            <div style="margin-bottom: 32px;">
                <h1 style="color: #C4A84C; font-size: 24px; margin: 0; letter-spacing: 1px;">BABANSE</h1>
                <p style="color: #6b6760; font-size: 12px; margin: 4px 0 0 0;">Hotel Management</p>
            </div>

            <h2 style="color: #ffffff; font-size: 20px; margin-bottom: 8px;">Verify your email address</h2>
            <p style="color: #9c9892; font-size: 14px; line-height: 1.6; margin-bottom: 32px;">
                Hello, click the button below to verify your email address. This link expires in <strong style="color: #ffffff;">5 minutes</strong>.
            </p>

            <div style="text-align: center; margin-bottom: 32px;">
                <a href="${url}" style="
                    display: inline-block;
                    background-color: #C4A84C;
                    color: #1A1815;
                    font-weight: bold;
                    font-size: 14px;
                    padding: 14px 32px;
                    border-radius: 10px;
                    text-decoration: none;
                    letter-spacing: 0.5px;
                ">
                    Verify Email Address
                </a>
            </div>

            <p style="color: #6b6760; font-size: 12px; line-height: 1.6;">
                If the button doesn't work, copy and paste this link into your browser:
            </p>
            <p style="
                color: #C4A84C;
                font-size: 12px;
                word-break: break-all;
                background-color: #242018;
                border: 1px solid #C4A84C33;
                border-radius: 8px;
                padding: 12px;
            ">
                ${url}
            </p>

            <p style="color: #6b6760; font-size: 13px; line-height: 1.6; margin-top: 24px;">
                If you didn't request this, you can safely ignore this email.
            </p>

            <div style="border-top: 1px solid #2a2723; margin-top: 32px; padding-top: 24px;">
                <p style="color: #6b6760; font-size: 12px; margin: 0;">
                    Best regards,<br>
                    <span style="color: #C4A84C;">Babanse Team</span>
                </p>
            </div>

        </div>
        `,
        text: `Hello,\n\nPlease verify your email address by visiting the link below:\n\n${url}\n\nThis link expires in 5 minutes.\n\nIf you didn't request this, please ignore this email.\n\nBest regards,\nBabanse Team`,
    });
};