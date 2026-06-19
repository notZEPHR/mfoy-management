import {auth} from "@/lib/auth/auth";
import { headers } from "next/headers";

export const apiAuthentication = async () => {
    const session = await auth.api.getSession({
        headers: await headers()
    })

    if (!session) {
        throw new Error("Unauthorized")
    }

    const userId = session.user.id;
    if (!userId) {
        throw new Error("User ID not found")
    }

    const organizationId = session.session.activeOrganizationId
    if (!organizationId) {
        throw new Error("Organization ID not found")
    }

    return { session, userId, organizationId }
}