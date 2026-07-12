'use client'

import React, {useEffect, useState} from 'react'
import Sidebar from "./sidebar";
import {VIEW_META} from "@/constants/utils";
import PageHeader from "@/components/page-header";
import {useOrgStore} from "@/lib/store/organization-store";
import {cn} from "@/lib/utils";
import {usePathname} from "next/navigation";
import ArchispaceLoader from "@/components/archispace-loader";
import { useUIStore } from "@/lib/store/ui-store";

const SidebarWrapper = ({ children }: { children: React.ReactNode }) => {
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
    const [mobileOpen, setMobileOpen] = useState(false)
    const activeView = useOrgStore((state) => state.activeView)
    const setActiveView = useOrgStore((state) => state.setActiveView)
    const pathname = usePathname()
    const isSigningOut = useUIStore((state) => state.isSigningOut)

    useEffect(() => {
        // Simple mapping of pathname to view ID
        // This could be more robust by matching against sidebar data
        const view = pathname === "/" ? "dashboard" : pathname.split("/").filter(Boolean)[0]?.replace(/-([a-z])/g, (_, c) => c.toUpperCase())
        if (view && view !== activeView) {
            setActiveView(view)
        }
    }, [pathname, activeView, setActiveView])

    const pageTitle = VIEW_META[activeView] || "Dashboard";

    if (isSigningOut) {
        return (
            <ArchispaceLoader text="Signing out"/>
        )
    }

    return (
        <div className="min-h-screen bg-background transition-colors duration-200">
            <Sidebar
                activeView={activeView}
                collapsed={sidebarCollapsed}
                onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
                mobileOpen={mobileOpen}
                onCloseMobile={() => setMobileOpen(false)}
            />
            <div
                className={cn(
                    "transition-all duration-300 min-h-screen",
                    sidebarCollapsed ? "lg:ml-16" : "lg:ml-60",
                    "ml-0"
                )}
            >
                <PageHeader
                    title={pageTitle}
                    sidebarCollapsed={sidebarCollapsed}
                    onMenuClick={() => setMobileOpen(true)}
                />
                <main className="pt-14">
                    <div className="px-4 sm:px-6 py-6 max-w-7xl mx-auto">
                        {children}
                    </div>
                </main>
            </div>
        </div>
    )
}
export default SidebarWrapper
