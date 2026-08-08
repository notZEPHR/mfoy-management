'use client'

import type {ReactNode} from "react"
import {useQuery} from "@tanstack/react-query"
import {useOrg} from "@/lib/context/org-context"
import {getMyPermissions} from "@/lib/actions/permissions/queries"
import {permits, type PermAction} from "@/lib/permissions/catalog"

/**
 * The viewer's permissions for the active org, fetched once and shared across the
 * app via react-query's cache. `can(resource, action)` drives what the UI shows;
 * the server still enforces every action independently.
 */
export const usePermissions = () => {
    const {activeOrganization} = useOrg()
    const orgId = activeOrganization?.id

    const {data, isLoading} = useQuery({
        queryKey: ["my-permissions", orgId],
        queryFn: () => getMyPermissions(),
        enabled: !!orgId,
        staleTime: 5 * 60 * 1000,
    })

    const can = (resource: string, action: PermAction): boolean =>
        !!data && (data.isOwner || permits(data.permissions, resource, action))

    return {
        can,
        isOwner: data?.isOwner ?? false,
        // `ready` is true once permissions have loaded; gate on it to avoid a
        // flash of controls before the answer is known.
        ready: !!data,
        isLoading,
    }
}

interface CanProps {
    resource: string
    action: PermAction
    children: ReactNode
    fallback?: ReactNode
}

/** Renders children only when the viewer has the given permission. */
export const Can = ({resource, action, children, fallback = null}: CanProps) => {
    const {can, ready} = usePermissions()
    if (!ready) return <>{fallback}</>
    return can(resource, action) ? <>{children}</> : <>{fallback}</>
}
