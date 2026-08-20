import {createAuthClient} from "better-auth/react"
import {passkeyClient} from "@better-auth/passkey/client"
import {auth} from "@/lib/auth/auth";
import {adminClient, inferAdditionalFields, inferOrgAdditionalFields, jwtClient, organizationClient, twoFactorClient} from "better-auth/client/plugins";


export const authClient = createAuthClient({
    plugins: [
        inferAdditionalFields<typeof auth>(),
        organizationClient({
            schema: inferOrgAdditionalFields<typeof auth>()
        }),
        adminClient(),
        // emailOTPClient(),
        adminClient(),
        twoFactorClient({
            onTwoFactorRedirect: () => {
                window.location.href = "/two-factor";
            }
        }),
        passkeyClient(),
        jwtClient()
    ],
    baseURL: process.env.BASE_URL,
})