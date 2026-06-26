'use client'

import React, {useEffect} from 'react'
import {useQueryClient} from "@tanstack/react-query";
import {supabaseClient} from "@/lib/supabase/client";
import {useAuth} from "@/lib/context/auth-context";

const RealtimeProvider = ({children}: { children: React.ReactNode }) => {
    const queryClient = useQueryClient()
    const {session} = useAuth()
    const userId = session?.user.id
    const orgId = session?.session.activeOrganizationId

    useEffect(() => {
        if (!userId) return

        const channel = supabaseClient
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
        return () => {
            supabaseClient.removeChannel(channel)
        };
    }, [userId, queryClient, orgId])
    return (
        <>{children}</>
    )
}
export default RealtimeProvider