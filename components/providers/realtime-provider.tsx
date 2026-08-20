'use client'

import React, {useEffect} from 'react'
import {useQueryClient} from "@tanstack/react-query";
import {clearSupabaseToken, getSupabaseToken, supabaseClient} from "@/lib/supabase/client";
import {useAuth} from "@/lib/context/auth-context";

const RealtimeProvider = ({children}: { children: React.ReactNode }) => {
    const queryClient = useQueryClient()
    const {session} = useAuth()
    const userId = session?.user.id
    const orgId = session?.session.activeOrganizationId

    useEffect(() => {
        if (!userId) return

        let channel: ReturnType<typeof supabaseClient.channel> | null = null
        let cancelled = false

        const setup = async () => {
            // RLS now gates Realtime delivery: postgres_changes only returns rows
            // the subscriber's JWT can SELECT. The socket's token can be stale or
            // unset (it's fetched once at client construction, possibly before
            // login), so refresh it and push it onto the socket BEFORE subscribing
            // — otherwise the channel joins unauthenticated and receives nothing.
            // This effect also re-runs on org change, so the token stays current.
            clearSupabaseToken()
            let token: string
            try {
                token = await getSupabaseToken()
            } catch {
                return
            }
            await supabaseClient.realtime.setAuth(token)
            if (cancelled) return

            channel = supabaseClient
                .channel(`user_notifications:${userId}`)
                .on("postgres_changes", {
                        event: "*",
                        schema: "public",
                        table: "user_notification",
                        filter: `user_id=eq.${userId}`,
                    },
                    () => {
                        queryClient.invalidateQueries({queryKey: ["notifications", orgId]});
                    }
                )
                .subscribe()
        }

        setup()

        return () => {
            cancelled = true
            if (channel) supabaseClient.removeChannel(channel)
        };
    }, [userId, queryClient, orgId])
    return (
        <>{children}</>
    )
}
export default RealtimeProvider