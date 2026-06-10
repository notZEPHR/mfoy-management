'use client'

import {useState} from "react";
import {cn, getOrgAvatar} from "@/lib/utils";
import {CheckCircle, ChevronDown, Plus} from "lucide-react";
import { Button } from "@/components/ui/button";
import {useOrg} from "@/lib/context/org-context";

interface OrganizationSwitcherProps {
    collapsed: boolean;
    onOrganizationChange?: () => void;
}

const OrganizationSwitcher = ({ collapsed, onOrganizationChange }:OrganizationSwitcherProps) => {
    const [open, setOpen] = useState(false);
    const {activeOrganization, setActiveOrganization, organizations} = useOrg()

    const handleSwitch = async (orgId: string) => {
        await setActiveOrganization({ organizationId: orgId})
        setOpen(false)
        onOrganizationChange?.()
    }
    return (
        <div className="relative">
            <Button
                onClick={() => setOpen(!open)}
                className="w-full flex items-center gap-2.5 px-3 py-5 rounded-lg hover:bg-sidebar-accent transition-colors bg-sidebar cursor-pointer"
            >
                <div className={cn(
                    "shrink-0 w-7 h-7 rounded-md flex items-center justify-center text-[11px] font-bold",
                    activeOrganization?.type === "hardware" ? "bg-[#5C7A58]/20 text-[#5C7A58]" : "bg-[#C4A84C]/20 text-[#8B7235]"
                )}>
                    {getOrgAvatar(activeOrganization?.name ?? "No organization")}
                </div>
                <div className={cn("flex-1 text-left min-w-0", collapsed && "lg:hidden")}>
                    <p className="text-xs font-semibold text-sidebar-foreground truncate">{activeOrganization ? activeOrganization?.name : "No organization found"}</p>
                    <p className="text-[10px] text-muted-foreground">{activeOrganization?.type}</p>
                </div>
                <ChevronDown size={12} className={cn(
                    "text-muted-foreground transition-transform duration-200 shrink-0",
                    open && "rotate-180",
                    collapsed && "lg:hidden"
                )} />
            </Button>
            {open && (
                <>
                    <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
                    <div className={cn(
                        "absolute top-full left-0 right-0 mt-1.5 bg-popover border border-border rounded-xl shadow-2xl overflow-hidden z-50 p-1",
                        collapsed && "lg:w-60 lg:left-0 lg:right-auto"
                    )}>
                        <div className="p-1.5 space-y-2">
                            <p className="text-[9px] text-muted-foreground px-2.5 py-1.5 uppercase tracking-widest font-bold">Your organizations</p>
                            {!organizations.length ? (
                                <p className="text-xs text-muted-foreground px-2.5 py-1.5 uppercase tracking-widest font-bold">
                                    No organizations found
                                </p>
                            ) : (
                                organizations.map((org) => (
                                    <Button
                                        key={org.id}
                                        onClick={() => handleSwitch(org.id)}
                                        className={cn(
                                            "w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left bg-popover hover:bg-muted/50 transition-colors",
                                            org.id === activeOrganization?.id && "bg-muted/60"
                                        )}
                                    >
                                        <div className={cn(
                                            "w-6 h-6 rounded flex items-center justify-center text-[10px] font-bold shrink-0",
                                            org.type === "hardware" ? "bg-[#5C7A58]/15 text-[#5C7A58]" : "bg-[#C4A84C]/15 text-[#8B7235]"
                                        )}>
                                            {getOrgAvatar(org.name)}
                                        </div>
                                        <div className="flex-1 space-y-0.5 min-w-0">
                                            <p className="text-xs font-medium text-foreground truncate">{org.name}</p>
                                            <p className="text-[10px] text-muted-foreground">{org.type === "hardware" ? "Hardware" : "Lodge"}</p>
                                        </div>
                                        {org.id === activeOrganization?.id && <CheckCircle size={12} className="text-[#C4A84C] shrink-0" />}
                                    </Button>
                                ))
                            )}
                            <div className="border-t border-border mt-1 pt-1">
                                <Button className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg bg-popover hover:bg-muted/50 transition-colors text-xs text-muted-foreground cursor-pointer">
                                    <Plus size={11} /> New organization
                                </Button>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
export default OrganizationSwitcher
