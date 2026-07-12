"use client"

import { createContext, useContext, ReactNode, useEffect, useState } from "react"
import { authClient } from "@/lib/auth/auth-client"

type Organization = typeof authClient.$Infer.Organization

interface OrgContextType {
    isOrgLoading: boolean
    isOrgSwitching: boolean
    activeOrganization: Organization | null
    organizations: Organization[]
    refetchOrganizations: () => void
    role: string | undefined
    setActiveOrganization: typeof authClient.organization.setActive
    updateOrganization: typeof authClient.organization.update
    setOrgSwitching: (val: boolean) => void
}

const OrgContext = createContext<OrgContextType | null>(null)

export const OrgProvider = ({ children }: { children: ReactNode }) => {
    const { data: organizations, refetch: refetchOrganizations } = authClient.useListOrganizations()
    const { data: activeOrganization, isPending: isOrgLoading } = authClient.useActiveOrganization()
    const [isOrgSwitching, setOrgSwitching] = useState(false)
    const { data: userRole } = authClient.useActiveMemberRole()
    const role = userRole?.role

    useEffect(() => {
        setOrgSwitching(false)
    }, [activeOrganization?.id])

    return (
        <OrgContext.Provider value={{
            isOrgLoading,
            isOrgSwitching,
            activeOrganization,
            organizations: organizations ?? [],
            refetchOrganizations,
            role,
            setActiveOrganization: authClient.organization.setActive,
            updateOrganization: authClient.organization.update,
            setOrgSwitching,
        }}>
            {children}
        </OrgContext.Provider>
    )
}

export const useOrg = () => {
    const context = useContext(OrgContext)
    if (!context) throw new Error("useOrg must be used within an OrgProvider")
    return context
}