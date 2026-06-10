'use client'

import {Button} from "@/components/ui/button";
import {Bell} from "lucide-react";
import {Popover, PopoverContent, PopoverTrigger} from "@/components/ui/popover";
import {NOTIFICATIONS} from "@/constants/utils";
import {cn} from "@/lib/utils";

const NotificationDialog = () => {

    return (
        <Popover>
            <PopoverTrigger
                render={
                    <Button
                        title="notifications"
                        variant="outline"
                        className="relative p-2 rounded-lg bg-background hover:bg-muted transition-colors cursor-pointer"
                    >
                        <Bell size={16} className="text-muted-foreground" />
                        <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#C4A84C]" />
                    </Button>
                }
            />
            <PopoverContent
                align="end"
                sideOffset={8}
                className="w-80 p-0 rounded-xl shadow-2xl border border-border bg-popover overflow-hidden"
            >
                <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                    <p className="text-sm font-semibold text-foreground">Notifications</p>
                    <Button className="bg-background text-xs text-[#C4A84C] font-semibold hover:bg-muted/40 hover:text-[#8B7235] transition-colors cursor-pointer">Mark all read</Button>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-border">
                    {NOTIFICATIONS.slice(0, 5).map((item) => (
                        <div key={item.id} className={cn("px-4 py-3 hover:bg-muted/30 transition-colors cursor-pointer", !item.read && "bg-muted-foreground/10")}>
                            <p className="text-xs text-foreground leading-relaxed">{item.message}</p>
                            <p className="text-[10px] text-muted-foreground mt-1">{item.time}</p>
                        </div>
                    ))}
                </div>
                <div className="px-4 py-2.5 border-t border-border">
                    <Button className="bg-background text-xs text-muted-foreground hover:text-foreground hover:bg-muted transition-colors w-full text-center cursor-pointer">View all notifications</Button>
                </div>
            </PopoverContent>
        </Popover>
    )
}
export default NotificationDialog
