import UserCreationForm from "./_components/user-creation-form";
import InvitationInvalid from "./_components/invitation-invalid";
import {getInvitationDetails} from "@/lib/dal/users";
import {getExpiryStatus} from "@/lib/utils";

const Page = async (props: PageProps<"/user-account-creation">) => {
    const searchParams = await props.searchParams;
    const invitationId = searchParams.invitationId as string;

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

    if (status !== "pending") return <InvitationInvalid reason="used" />
    if ((expiresAt && new Date(expiresAt)) < new Date()) return <InvitationInvalid reason="expired" />

    const expiry = getExpiryStatus(expiresAt)
    if (expiry.expired) return <InvitationInvalid reason="expired" />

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
