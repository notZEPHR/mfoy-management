import {sendEmail} from "./send-email";
import {User} from "better-auth";

interface WelcomeEmailData {
    user: Omit<User, "id" | "createdAt" | "updatedAt" | "emailVerified">;
}

export const sendWelcomeEmail = async ({ user }: WelcomeEmailData) => {
    await sendEmail({
        from: `Archispace <${process.env.POSTMARK_WELCOME_EMAIL!}>`,
        to: user.email,
        subject: "Welcome to Archispace Management!",
        html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #0D1018; padding: 40px 32px; border-radius: 16px;">

            <div style="margin-bottom: 32px;">
                <h1 style="color: #4A6FB5; font-size: 24px; margin: 0; letter-spacing: 1px;">ARCHISPACE MANAGEMENT</h1>
                <p style="color: #6b7385; font-size: 12px; margin: 4px 0 0 0;">Business Management Platform</p>
            </div>

            <h2 style="color: #ffffff; font-size: 20px; margin-bottom: 8px;">Welcome aboard, ${user.name.split(" ")[0]}!</h2>
            <p style="color: #9ca3b8; font-size: 14px; line-height: 1.6; margin-bottom: 32px;">
                Your account has been verified and your workspace is ready. We're excited to have you on board.
            </p>

            <div style="
                background-color: #131724;
                border: 1px solid #4A6FB533;
                border-radius: 12px;
                padding: 20px 24px;
                margin-bottom: 32px;
            ">
                <p style="color: #6b7385; font-size: 11px; text-transform: uppercase; letter-spacing: 2px; margin: 0 0 16px 0;">What you can do now</p>
                <div style="display: flex; flex-direction: column; gap: 10px;">
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <div style="width: 6px; height: 6px; border-radius: 50%; background-color: #4A6FB5; flex-shrink: 0;"></div>
                        <p style="color: #9ca3b8; font-size: 13px; margin: 0;">Manage your inventory and sales</p>
                    </div>
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <div style="width: 6px; height: 6px; border-radius: 50%; background-color: #4A6FB5; flex-shrink: 0;"></div>
                        <p style="color: #9ca3b8; font-size: 13px; margin: 0;">Track bookings and room management</p>
                    </div>
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <div style="width: 6px; height: 6px; border-radius: 50%; background-color: #4A6FB5; flex-shrink: 0;"></div>
                        <p style="color: #9ca3b8; font-size: 13px; margin: 0;">Generate reports and invoices</p>
                    </div>
                </div>
            </div>

            <div style="text-align: center; margin-bottom: 32px;">
                <a href="${process.env.NEXT_PUBLIC_APP_URL}" style="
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
                    Go to your workspace
                </a>
            </div>

            <p style="color: #6b7385; font-size: 13px; line-height: 1.6;">
                If you have any questions or need help getting started, feel free to reach out — we're happy to help.
            </p>

            <div style="border-top: 1px solid #1f2433; margin-top: 32px; padding-top: 24px;">
                <p style="color: #6b7385; font-size: 12px; margin: 0;">
                    Best regards,<br>
                    <span style="color: #4A6FB5;">Archispace Management Team</span>
                </p>
            </div>

        </div>
        `,
        text: `Hello ${user.name},\n\nWelcome to Archispace Management! Your account has been verified and your workspace is ready.\n\nYou can now manage your inventory, track bookings, generate reports and invoices, and much more.\n\nVisit your workspace: ${process.env.NEXT_PUBLIC_APP_URL}\n\nIf you have any questions, feel free to reach out.\n\nBest regards,\nArchispace Management Team`,
    });
};