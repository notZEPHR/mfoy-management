import {sendEmail} from "./send-email";
import {capitalizeFirstLetter} from "@/lib/utils";

interface OrganizationInviteData {
    email: string;
    organization: { name: string };
    inviter: { name: string };
    invitation: { id: string };
}

export const sendOrganizationInviteEmail = async ({
                                                      email,
                                                      organization,
                                                      inviter,
                                                      invitation,
                                                  }: OrganizationInviteData) => {
    const invitationUrl = `${process.env.NEXT_PUBLIC_APP_URL}/user-account-creation?invitationId=${invitation.id}&inviterName=${inviter.name}`;
    const orgName = capitalizeFirstLetter(organization.name);
    const inviterName = capitalizeFirstLetter(inviter.name);

    await sendEmail({
        from: `Archispace <${process.env.POSTMARK_INVITE_EMAIL!}>`,
        to: email,
        subject: `You're invited to join ${orgName}`,
        html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #0D1018; padding: 40px 32px; border-radius: 16px;">

            <div style="margin-bottom: 32px;">
                <h1 style="color: #4A6FB5; font-size: 24px; margin: 0; letter-spacing: 1px;">ARCHISPACE</h1>
                <p style="color: #6b7385; font-size: 12px; margin: 4px 0 0 0;">Business Management</p>
            </div>

            <h2 style="color: #ffffff; font-size: 20px; margin-bottom: 8px;">You've been invited</h2>
            <p style="color: #9ca3b8; font-size: 14px; line-height: 1.6; margin-bottom: 32px;">
                <strong style="color: #ffffff;">${inviterName}</strong> has invited you to join
                <strong style="color: #ffffff;">${orgName}</strong> on Archispace. Click the button below to accept. This invitation expires in <strong style="color: #ffffff;">1 day</strong>.
            </p>

            <div style="text-align: center; margin-bottom: 32px;">
                <a href="${invitationUrl}" style="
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
                    Accept Invitation
                </a>
            </div>

            <p style="color: #6b7385; font-size: 12px; line-height: 1.6;">
                If the button doesn't work, copy and paste this link into your browser:
            </p>
            <p style="
                color: #8FA9D6;
                font-size: 12px;
                word-break: break-all;
                background-color: #131724;
                border: 1px solid #4A6FB533;
                border-radius: 8px;
                padding: 12px;
            ">
                ${invitationUrl}
            </p>

            <p style="color: #6b7385; font-size: 13px; line-height: 1.6; margin-top: 24px;">
                If you weren't expecting this invitation, you can safely ignore this email or contact support.
            </p>

            <div style="border-top: 1px solid #1f2433; margin-top: 32px; padding-top: 24px;">
                <p style="color: #6b7385; font-size: 12px; margin: 0;">
                    Best regards,<br>
                    <span style="color: #4A6FB5;">Archispace Team</span>
                </p>
            </div>

        </div>
        `,
        text: `Hello,\n\n${inviterName} has invited you to join ${orgName} on Archispace.\n\nAccept the invitation using the link below:\n\n${invitationUrl}\n\nThis invitation expires in 7 days.\n\nIf you weren't expecting this invitation, you can safely ignore this email or contact support.\n\nBest regards,\nArchispace Team`,
    });
};