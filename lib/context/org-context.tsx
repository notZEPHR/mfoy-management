"use client"

import { createContext, useContext, ReactNode } from "react"
import { authClient } from "@/lib/auth/auth-client"

type Organization = typeof authClient.$Infer.Organization

interface OrgContextType {
    isOrgLoading: boolean
    activeOrganization: Organization | null
    organizations: Organization[]
    setActiveOrganization: typeof authClient.organization.setActive
}

const OrgContext = createContext<OrgContextType | null>(null)

export const OrgProvider = ({ children }: { children: ReactNode }) => {
    const { data: organizations } = authClient.useListOrganizations()
    const { data: activeOrganization, isPending: isOrgLoading } = authClient.useActiveOrganization()


    return (
        <OrgContext.Provider value={{
            isOrgLoading,
            activeOrganization,
            organizations: organizations ?? [],
            setActiveOrganization: authClient.organization.setActive,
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