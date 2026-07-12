import UserCreationForm from "./_components/user-creation-form";
import InvitationInvalid from "./_components/invitation-invalid";
import {getInvitationDetails} from "@/lib/dal/users";
import {getExpiryStatus} from "@/lib/utils";
import {db} from "@/drizzle";
import {user} from "@/drizzle/schema/auth-schema";
import { sql, eq } from "drizzle-orm";
import {auth} from "@/lib/auth/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import AcceptInvitationConfirm from "@/app/(auth)/accept-invitation/_components/accept-invitation-confirm";

const Page = async (props: PageProps<"/user-account-creation">) => {
    const session = await auth.api.getSession({ headers: await headers() })
    const searchParams = await props.searchParams;
    const invitationId = searchParams.invitationId as string;
    const inviterName = searchParams.inviterName as string;

    if (!invitationId) return <InvitationInvalid reason="missing" />

    const data = await getInvitationDetails(invitationId)

    if (!data) return <InvitationInvalid reason="not-found" />

    const organizationId = data?.organizationId;
    const role = data?.role;
    const status = data?.status;
    const expiresAt = data?.expiresAt;
    const staffName = data?.staffName;
    const staffPhone = data?.staffPhone;
    const staffPosition = data?.staffPosition;
    const orgName = data?.organizationName;
    const email = data?.email;

    if (!organizationId || !role || !staffName || !staffPhone || !staffPosition || !orgName) throw new Error("Missing required fields")

    if (status === "canceled") return <InvitationInvalid reason="canceled" />
    if (status === "rejected") return <InvitationInvalid reason="rejected" />
    if (status !== "pending" && status !== "rejected") return <InvitationInvalid reason="used" />
    if ((expiresAt && new Date(expiresAt)) < new Date()) return <InvitationInvalid reason="expired" />

    const expiry = getExpiryStatus(expiresAt)
    if (expiry.expired) return <InvitationInvalid reason="expired" />

    const [existingUser] = await db
        .select({ id: user.id })
        .from(user)
        .where(eq(sql`lower(${user.email})`, email.toLowerCase()))
        .limit(1)

    if (existingUser) {
        if (session?.user.email.toLowerCase() === email.toLowerCase()) {
            return (
                <AcceptInvitationConfirm
                    invitationId={invitationId}
                    organizationId={organizationId}
                    orgName={orgName}
                    role={role}
                    inviterName={inviterName}
                    position={staffPosition}
                    expiry={expiry}
                />
            )
        }

        redirect(`/sign-in?invitationId=${invitationId}&organizationId=${organizationId}&role=${role}`)
    }

    return (
        <main>
            <UserCreationForm
                organizationId={organizationId}
                invitationId={invitationId}
                orgName={orgName}
                name={staffName}
                phone={staffPhone}
                email={email}
                expiry={expiry}
                role={role}
                position={staffPosition}
            />
        </main>
    )
}
export default Page
