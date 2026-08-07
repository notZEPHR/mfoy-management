import {headers} from "next/headers";
import {forbidden} from "next/navigation";
import {auth} from "@/lib/auth/auth";
import AuditWrapper from "@/app/(root)/(workspace)/audit/_components/audit-wrapper";

const AuditPage = async () => {
    // Owner-only. Gate on the server so the page never renders for anyone else,
    // regardless of what the client-side sidebar chooses to show.
    const member = await auth.api.getActiveMember({ headers: await headers() })
    if (member?.role !== "owner") forbidden()

    return <AuditWrapper />
}

export default AuditPage
