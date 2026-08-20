import { importJWK, SignJWT } from "jose";
import {auth} from "@/lib/auth/auth";


export async function GET(request: Request) {
    const session = await auth.api.getSession({
        headers: request.headers,
    });

    if (!session) {
        return Response.json(
            { error: "Unauthorized" },
            { status: 401 }
        );
    }

    // Tenant pivot + coarse role for RLS. The role is the ACTIVE membership role
    // (owner/admin/member, possibly comma-separated), resolved server-side the
    // same way lib/permissions/resolve.ts does — never trusted from the client.
    // Only queried when an org is active; a member row is absent otherwise.
    const activeOrganizationId = session.session.activeOrganizationId ?? null;
    let userRole: string | null = null;
    if (activeOrganizationId) {
        try {
            const member = await auth.api.getActiveMember({
                headers: request.headers,
            });
            userRole = member?.role ?? null;
        } catch {
            userRole = null;
        }
    }

    try {
        const { key_ops, ...jwk } = JSON.parse(
            process.env.SUPABASE_PRIVATE_KEY_JWK!
        );

        const privateKey = await importJWK(jwk, "ES256");

        const token = await new SignJWT({
            sub: session.user.id,
            role: "authenticated",
            organization_id: activeOrganizationId,
            user_role: userRole,
        })
            .setProtectedHeader({
                alg: "ES256",
                kid: jwk.kid,
            })
            .setIssuer("supabase")
            .setExpirationTime("1h")
            .sign(privateKey);

        return Response.json({ token });
    } catch (err) {
        console.error("[supabase-token]", err);

        return Response.json(
            { error: "Internal Server Error" },
            { status: 500 }
        );
    }
}