'use client'

import React from 'react'
import { Button } from "@/components/ui/button";
import {cn, getAvatarFallback} from "@/lib/utils";
import {ChevronLeft, ChevronRight} from "lucide-react";
import Image from "next/image";
import OrganizationSwitcher from "@/app/(root)/_components/organization-switcher";
import {useOrgStore} from "@/lib/store/organization-store";
import Link from "next/link";
import {getSidebarData} from "@/lib/sidebar-data";
import {Route} from "next";
import {useRouter} from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import {useOrg} from "@/lib/context/org-context";
import {useAuth} from "@/lib/context/auth-context";
import {usePermissions} from "@/lib/permissions/client";

interface SidebarProps {
    activeView: string;
    collapsed: boolean;
    onToggle: () => void;
    mobileOpen?: boolean;
    onCloseMobile?: () => void;
}
const Sidebar = ({ activeView, collapsed, onToggle, mobileOpen, onCloseMobile }: SidebarProps) => {
    const {session, isPending} = useAuth()
    const {isOrgSwitching} = useOrg()
    const name = session?.user?.name ?? ""
    const image = session?.user?.image

    const {activeOrganization, isOrgLoading, role: userRole} = useOrg()
    const {can, ready: permsReady} = usePermissions()
    const {push} = useRouter()
    const setActiveView = useOrgStore((state) => state.setActiveView)
    const navItem = (item: { id: string; label: string; icon: React.ElementType; url: Route }) => {
        const Icon = item.icon;
        const active = activeView === item.id;
        return (
            <Link
                key={item.id}
                href={item.url}
                onClick={() => {
                    setActiveView(item.id)
                    if (mobileOpen && onCloseMobile) onCloseMobile()
                }}
                title={collapsed ? item.label : undefined}
                className={cn(
                    "w-full flex items-center justify-start gap-2.5 px-2.5 py-2 styled-shape rounded-lg text-left transition-all text-sm bg-sidebar cursor-pointer",
                    collapsed && "justify-center",
                    active
                        ? "bg-[#214079]/12 text-[#3D5A8B] font-semibold hover:bg-[#214079]/12"
                        : "text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground font-medium"
                )}
            >
                <Icon size={15} className={cn("shrink-0", active && "text-[#214079]")} />
                <span className={cn("truncate", collapsed && "lg:hidden")}>{item.label}</span>
                {!collapsed && active && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-[#214079] shrink-0" />}
                {collapsed && active && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-[#214079] shrink-0 lg:hidden" />}
            </Link>
        );
    };

    const data = getSidebarData(activeOrganization?.type as "hardware" | "lodge" ?? "hardware" )
        .map((group) => ({
            ...group,
            // Only surface what the viewer can view; the page itself also gates
            // server-side. Owner sees everything.
            items: group.items.filter((item) => can(item.resource, "view")),
        }))
        .filter((group) => group.items.length > 0)

    return (
        <>
            {/* Mobile Overlay */}
            <div
                className={cn(
                    "fixed inset-0 bg-background/80 backdrop-blur-sm z-40 lg:hidden transition-opacity duration-300",
                    mobileOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
                )}
                onClick={onCloseMobile}
            />

            <aside className={cn(
                "fixed left-0 top-0 bottom-0 bg-sidebar border-r border-sidebar-border flex flex-col transition-all duration-300 z-50",
                "lg:translate-x-0",
                mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
                collapsed ? "lg:w-16" : "lg:w-60",
                "w-64" // Fixed width on mobile
            )}>
                <div className={cn("flex items-center px-3 py-4 border-b border-sidebar-border", collapsed ? "lg:justify-center" : "justify-between")}>
                    <div className={cn("flex items-center gap-2.5", collapsed && "lg:justify-center")}>
                        <Image
                            src="/logo.png"
                            alt="Archispace Logo"
                            className="object-cover inset-0 w-10 h-10"
                            width={80}
                            height={100}
                        />
                        <div className="flex flex-col items-start justify-center">
                            <span className={cn("font-extrabold text-sidebar-foreground text-xl tracking-tight", collapsed && "lg:hidden")}>Archispace</span>
                            <span className={cn("text-sidebar-foreground text-xs tracking-tight", collapsed && "lg:hidden")}>Management</span>
                        </div>
                    </div>
                    <Button
                        onClick={mobileOpen ? onCloseMobile : onToggle}
                        className={cn(
                            "p-1 rounded-md bg-sidebar hover:bg-sidebar-accent text-muted-foreground transition-colors cursor-pointer",
                            collapsed && "lg:hidden"
                        )}
                    >
                        <ChevronLeft size={14} />
                    </Button>
                </div>

                <div className="px-2 py-3 border-b border-sidebar-border">
                    {(isOrgLoading || isOrgSwitching) ? (
                        <Skeleton className="h-10 w-full" />
                    ) : (
                        <OrganizationSwitcher
                            collapsed={collapsed}
                            onOrganizationChange={() => {
                                if (mobileOpen && onCloseMobile) {
                                    onCloseMobile();
                                }
                            }}
                        />
                    )}
                </div>

                <div className="flex-1 overflow-y-auto py-3 px-2">
                    {(isPending || isOrgLoading || isOrgSwitching || !permsReady) ? (
                        <div className="space-y-3 px-1">
                            {Array.from({ length: 5 }).map((_, i) => (
                                <Skeleton key={i} className="h-8 w-full styled-shape rounded-lg" />
                            ))}
                            <div className="border-t border-sidebar-border mb-4" />
                            {Array.from({ length: 5 }).map((_, i) => (
                                <Skeleton key={i} className="h-8 w-full styled-shape rounded-lg" />
                            ))}
                        </div>
                    ) : (
                        data.map((group) => (
                            <React.Fragment key={group.title}>
                                <p className={cn(
                                    "text-[9px] text-muted-foreground uppercase tracking-widest px-2.5 pb-2 font-bold",
                                    collapsed && "lg:hidden"
                                )}>
                                    {group.title}
                                </p>
                                <div className={cn("space-y-0.5", data.indexOf(group) !== data.length - 1 && "mb-4")}>
                                    {group.items.map(navItem)}
                                </div>
                                {data.indexOf(group) !== data.length - 1 && (
                                    <div className="border-t border-sidebar-border mb-4" />
                                )}
                            </React.Fragment>
                        ))
                    )}
                </div>

                <div className="px-2 py-3 border-t border-sidebar-border space-y-0.5">
                    <Button
                        onClick={() => {
                            push("/profile")
                            setActiveView("profile")
                            if (mobileOpen && onCloseMobile) onCloseMobile()
                        }}
                        className={cn(
                            "w-full flex items-center gap-2.5 styled-shape rounded-lg bg-sidebar hover:bg-sidebar-accent transition-colors cursor-pointer justify-start",
                            collapsed ? "lg:justify-center lg:py-5" : "p-6"
                        )}
                    >
                        {(isPending || isOrgLoading) ? (
                            <div className="flex items-center gap-2.5">
                                <Skeleton className="h-8 w-8 rounded-full shrink-0" />
                                <div className={cn("flex-1 space-y-1", collapsed && "lg:hidden")}>
                                    <Skeleton className="h-3.5 w-30" />
                                    <Skeleton className="h-3 w-20" />
                                </div>
                            </div>
                        ) : (
                            <>
                                {image ? (
                                    <Image
                                        src={image}
                                        alt="User"
                                        className="w-6 h-6 rounded-full shrink-0 bg-muted object-cover"
                                        width={50}
                                        height={50}
                                    />
                                ) : (
                                    <div className="w-8 h-8 rounded-full shrink-0 bg-muted flex items-center justify-center text-muted-foreground">{getAvatarFallback(name)}</div>
                                )}
                                <div className={cn("flex-1 text-left min-w-0", collapsed && "lg:hidden")}>
                                    <p className="text-xs font-semibold text-sidebar-foreground truncate">{name}</p>
                                    <p className="text-[10px] text-muted-foreground">{userRole}</p>
                                </div>
                            </>
                        )}
                    </Button>
                    {collapsed && (
                        <Button onClick={onToggle} className="hidden lg:flex w-full items-center justify-center py-2 styled-shape rounded-lg text-muted-foreground bg-sidebar hover:bg-sidebar-accent transition-colors">
                            <ChevronRight size={14} />
                        </Button>
                    )}
                </div>
            </aside>
        </>
    );
}
export default Sidebar
