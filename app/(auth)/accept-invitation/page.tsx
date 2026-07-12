import { redirect } from "next/navigation";
import AcceptInvitationRunner from "@/app/(auth)/accept-invitation/_components/accept-invitation-runner";
import {auth} from "@/lib/auth/auth";
import { headers } from "next/headers";

const AcceptInvitation = async (props: PageProps<"/accept-invitation">) => {
    const session = await auth.api.getSession({ headers: await headers() });

    if (!session) redirect("/sign-in");
    const searchParams = await props.searchParams;
    const invitationId = searchParams.invitationId as string;
    const organizationId = searchParams.organizationId as string;
    const role = searchParams.role as string;

    if (!invitationId || !organizationId) redirect("/");


    return <AcceptInvitationRunner organizationId={organizationId} invitationId={invitationId} role={role} />
}
export default AcceptInvitation
