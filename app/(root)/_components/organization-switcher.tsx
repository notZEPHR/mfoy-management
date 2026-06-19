'use client'

import {useEffect, useRef, useState} from "react";
import {cn, getOrgAvatar} from "@/lib/utils";
import {Building2, CheckCircle, ChevronDown, Plus} from "lucide-react";
import { Button } from "@/components/ui/button";
import {useOrg} from "@/lib/context/org-context";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger
} from "@/components/ui/dialog";
import OrganizationForm from "@/app/(root)/_components/organization-form";
import { toast } from "sonner";
import {useOrgStore} from "@/lib/store/organization-store";
import { useRouter } from "next/navigation";
import {useNetwork} from "@/components/providers/network-provider";

interface OrganizationSwitcherProps {
    collapsed: boolean;
    onOrganizationChange?: () => void;
}

const OrganizationSwitcher = ({ collapsed, onOrganizationChange }:OrganizationSwitcherProps) => {
    const {isOnline} = useNetwork()
    const {push} = useRouter()
    const setActiveView = useOrgStore((state) => state.setActiveView)
    const [open, setOpen] = useState(false);
    const [dialogOpen, setDialogOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const {activeOrganization, setActiveOrganization, organizations, setOrgSwitching} = useOrg()
    // const setLoading = useOrgStore((state) => state.setLoading)

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setOpen(false);
            }
        };

        if (open) {
            document.addEventListener("mousedown", handleClickOutside);
        } else {
            document.removeEventListener("mousedown", handleClickOutside);
        }

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [open]);

    const handleSwitch = async (orgId: string) => {
        try {
            setOpen(false)
            push("/")
            setOrgSwitching(true)
            onOrganizationChange?.()
            await setActiveOrganization({organizationId: orgId})
            setActiveView("dashboard")
        } catch (error: any) {
            setOrgSwitching(false)
            toast.error(error?.error.message || "Failed to switch organization. Please try again.")
        }
    }
    return (
        <div className="relative" ref={containerRef}>
            <Button
                onClick={() => setOpen(!open)}
                className="w-full flex items-center gap-2.5 px-3 py-5 styled-shape rounded-lg hover:bg-sidebar-accent transition-colors bg-sidebar cursor-pointer"
            >
                <div className={cn(
                    "shrink-0 w-7 h-7 rounded-md flex items-center justify-center text-[11px] font-bold",
                    activeOrganization?.type === "hardware" ? "bg-[#5C7A58]/20 text-[#7A9476]" : "bg-[#214079]/20 text-[#3D5A8B]"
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
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogTrigger className="hidden"/>
                <DialogContent className="styled-shape rounded-lg">
                    <DialogHeader className="flex flex-row gap-3 pt-3">
                        <div className="w-10 h-10 bg-[#214079]/15 styled-shape rounded-lg flex items-center justify-center">
                            <Building2 size={18} className="text-[#214079]" />
                        </div>
                        <div className="leading-2">
                            <DialogTitle>New Organization</DialogTitle>
                            <DialogDescription>Set up a new workspace</DialogDescription>
                        </div>
                    </DialogHeader>
                    <OrganizationForm onSave={() => setDialogOpen(false)}/>
                </DialogContent>
            </Dialog>
            {open && (
                <div className={cn(
                    "absolute top-full left-0 right-0 mt-1.5 bg-popover border border-border styled-shape rounded-lg shadow-2xl overflow-hidden z-50 p-1",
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
                                        disabled={!isOnline}
                                        key={org.id}
                                        onClick={() => handleSwitch(org.id)}
                                        className={cn(
                                            "w-full flex items-center gap-2.5 px-2.5 py-2 styled-shape rounded-lg text-left bg-popover hover:bg-muted/50 transition-colors cursor-pointer",
                                            org.id === activeOrganization?.id && "bg-muted/60"
                                        )}
                                    >
                                        <div className={cn(
                                            "w-6 h-6 rounded flex items-center justify-center text-[10px] font-bold shrink-0",
                                            org.type === "hardware" ? "bg-[#5C7A58]/15 text-[#5C7A58]" : "bg-[#214079]/15 text-[#3D5A8B]"
                                        )}>
                                            {getOrgAvatar(org.name)}
                                        </div>
                                        <div className="flex-1 space-y-0.5 min-w-0">
                                            <p className="text-xs font-medium text-foreground truncate">{org.name}</p>
                                            <p className="text-[10px] text-muted-foreground">{org.type === "hardware" ? "Hardware" : "Lodge"}</p>
                                        </div>
                                        {org.id === activeOrganization?.id && <CheckCircle size={12} className="text-[#214079] shrink-0" />}
                                    </Button>
                                ))
                            )}
                            <div className="border-t border-border mt-1 pt-1">
                                <Button
                                    onClick={() => {
                                        setOpen(false)
                                        setDialogOpen(true)
                                    }}
                                    className="w-full flex items-center gap-2 px-2.5 py-2 styled-shape rounded-lg bg-popover hover:bg-muted/50 transition-colors text-xs text-muted-foreground cursor-pointer"
                                >
                                    <Plus size={11} /> New organization
                                </Button>
                            </div>
                        </div>
                    </div>
            )}
        </div>
    );
}
export default OrganizationSwitcher
