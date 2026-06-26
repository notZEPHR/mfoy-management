'use client'

import {Menu} from "lucide-react";
import ThemeToggle from "@/components/theme-toggle";
import NotificationDialog from "@/components/notification-dialog";
import {Button} from "@/components/ui/button";
import {cn} from "@/lib/utils";
import SignOutButton from "@/app/(root)/_components/sign-out-button";
import {useOrg} from "@/lib/context/org-context";
import {Skeleton} from "@/components/ui/skeleton";
import {useAuth} from "@/lib/context/auth-context";

interface PageHeaderProps {
    title: string;
    sidebarCollapsed: boolean;
    onMenuClick?: () => void;
}

const PageHeader = ({ title, sidebarCollapsed, onMenuClick }: PageHeaderProps) => {
    const {isOrgSwitching, activeOrganization} = useOrg()
    const {isPending} = useAuth()

    const orgId = activeOrganization?.id

    return (
        <header
            className={cn(
                "h-14 shadow-lg bg-background/90 backdrop-blur-sm fixed top-0 right-0 z-30 flex items-center px-4 sm:px-5 gap-3 transition-all duration-300",
                sidebarCollapsed ? "lg:left-16" : "lg:left-60",
                "left-0"
            )}
        >
            <Button
                variant="ghost"
                size="icon"
                onClick={onMenuClick}
                className="lg:hidden -ml-1 h-9 w-9 text-muted-foreground cursor-pointer"
                aria-label="Toggle sidebar"
            >
                <Menu size={20} />
            </Button>
            <div className="flex-1 min-w-0">
                <h1 className="text-sm font-semibold text-foreground truncate">
                    {(isOrgSwitching || isPending)
                        ? <Skeleton className="h-5 w-40 styled-shape rounded-lg"/>
                        : title
                    }
                </h1>
            </div>
            <div className="flex items-center gap-1.5">
                {/*<div className="hidden md:flex items-center gap-2 bg-muted/50 rounded-lg px-3 py-1.5 text-sm text-muted-foreground w-52 cursor-pointer hover:bg-muted transition-colors border border-border">*/}
                {/*    <Search size={13} />*/}
                {/*    <span className="flex-1 text-xs">Search anything...</span>*/}
                {/*    <kbd className="text-[10px] bg-card border border-border px-1.5 py-0.5 rounded font-mono text-muted-foreground">⌘K</kbd>*/}
                {/*</div>*/}
                <NotificationDialog orgId={orgId}/>
                <ThemeToggle/>
                <SignOutButton/>
            </div>
        </header>
    );
}
export default PageHeader
