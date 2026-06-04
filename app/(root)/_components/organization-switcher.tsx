'use client'

import {Organization} from "@/types/utils";
import {useState} from "react";
import {cn} from "@/lib/utils";
import {CheckCircle, ChevronDown, Plus} from "lucide-react";
import {useOrgStore} from "@/lib/store/organization-store";
import { Button } from "@/components/ui/button";

interface OrganizationSwitcherProps {
    currentOrg: Organization | null;
    organizations: Organization[];
    collapsed: boolean;
    onOrganizationChange?: () => void;
}

const OrganizationSwitcher = ({ currentOrg, organizations, collapsed, onOrganizationChange }:OrganizationSwitcherProps) => {
    const [open, setOpen] = useState(false);
    const setActiveOrg = useOrgStore((state) => state.setActiveOrganization)

    const handleSwitch = (org: Organization) => {
        setActiveOrg(org)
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
                    currentOrg?.type === "hardware" ? "bg-[#5C7A58]/20 text-[#5C7A58]" : "bg-[#C4A84C]/20 text-[#8B7235]"
                )}>
                    {currentOrg?.avatar}
                </div>
                <div className={cn("flex-1 text-left min-w-0", collapsed && "lg:hidden")}>
                    <p className="text-xs font-semibold text-sidebar-foreground truncate">{currentOrg?.name}</p>
                    <p className="text-[10px] text-muted-foreground">{currentOrg?.plan}</p>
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
                            {organizations.map((org) => (
                                <Button
                                    key={org.id}
                                    onClick={() => handleSwitch(org)}
                                    className={cn(
                                        "w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left bg-popover hover:bg-muted/50 transition-colors",
                                        org.id === currentOrg?.id && "bg-muted/60"
                                    )}
                                >
                                    <div className={cn(
                                        "w-6 h-6 rounded flex items-center justify-center text-[10px] font-bold shrink-0",
                                        org.type === "hardware" ? "bg-[#5C7A58]/15 text-[#5C7A58]" : "bg-[#C4A84C]/15 text-[#8B7235]"
                                    )}>
                                        {org.avatar}
                                    </div>
                                    <div className="flex-1 space-y-0.5 min-w-0">
                                        <p className="text-xs font-medium text-foreground truncate">{org.name}</p>
                                        <p className="text-[10px] text-muted-foreground">{org.type === "hardware" ? "Hardware" : "Lodge"} · {org.plan}</p>
                                    </div>
                                    {org.id === currentOrg?.id && <CheckCircle size={12} className="text-[#C4A84C] shrink-0" />}
                                </Button>
                            ))}
                            <div className="border-t border-border mt-1 pt-1">
                                <Button className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg bg-popover hover:bg-muted/50 transition-colors text-xs text-muted-foreground">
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
