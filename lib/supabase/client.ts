import {createClient} from "@supabase/supabase-js";

let cachedToken: string | null = null;
let tokenExpiresAt = 0;

export const getSupabaseToken = async (): Promise<string> => {
    if (cachedToken && Date.now() < tokenExpiresAt - 600_000) {
        return cachedToken
    }

    const res = await fetch('/api/auth/supabase-token')
    if (!res.ok) throw new Error('Failed to fetch Supabase token')

    const { token } = await res.json()
    cachedToken = token

    tokenExpiresAt = Date.now() + 60 * 60 * 1000;
    return token
}

// The token now encodes the active organization, so it must be dropped whenever
// the active org changes — otherwise queries keep using the previous org's claim
// until the cached token expires. Call this on org switch (and on login).
export const clearSupabaseToken = () => {
    cachedToken = null
    tokenExpiresAt = 0
}
export const supabaseClient = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_PROJECT_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
        accessToken: getSupabaseToken,
    }
)