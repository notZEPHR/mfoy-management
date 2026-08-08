import {headers} from "next/headers";
import {forbidden} from "next/navigation";
import {auth} from "@/lib/auth/auth";
import RolesWrapper from "@/app/(root)/(workspace)/roles/_components/roles-wrapper";

const RolesPage = async () => {
    // Owner-only. Gate on the server so the page never renders for anyone else,
    // regardless of what the client-side sidebar chooses to show.
    const member = await auth.api.getActiveMember({ headers: await headers() })
    if (member?.role !== "owner") forbidden()

    return (
        <div>
            <RolesWrapper/>
        </div>
    )
}

export default RolesPage
