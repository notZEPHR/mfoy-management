'use client'

import {Button} from "@/components/ui/button";
import {Bell} from "lucide-react";
import {Popover, PopoverContent, PopoverTrigger} from "@/components/ui/popover";
import {NOTIFICATIONS} from "@/constants/utils";
import {cn} from "@/lib/utils";

const NotificationDialog = () => {
    const hasUnread = NOTIFICATIONS.some(n => !n.read)
    return (
        <Popover>
            <PopoverTrigger
                render={
                    <Button
                        title="notifications"
                        variant="ghost"
                        className="relative p-2 styled-shape rounded-lg shadow-md bg-background hover:bg-muted transition-colors cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm"
                    >
                        <Bell size={16} className="text-muted-foreground" />
                        {hasUnread && (
                            <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#214079]" />
                        )}
                    </Button>
                }
            />
            <PopoverContent
                align="end"
                sideOffset={8}
                className="w-80 p-0 styled-shape rounded-lg shadow-2xl bg-popover overflow-hidden"
            >
                <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                    <p className="text-sm font-semibold text-foreground">Notifications</p>
                    {hasUnread && (
                        <Button
                            variant="ghost"
                            size="sm"
                            className="text-xs text-[#214079] font-semibold hover:text-[#3D5A8B] hover:bg-transparent cursor-pointer h-auto p-0"
                        >
                            Mark all read
                        </Button>
                    )}
                </div>

                {NOTIFICATIONS.length === 0 ? (
                    <div className="px-4 py-10 text-center">
                        <Bell size={24} className="text-muted-foreground/40 mx-auto mb-2" />
                        <p className="text-sm text-muted-foreground">No notifications yet</p>
                    </div>
                ) : (
                    <div className="max-h-80 overflow-y-auto divide-y divide-border">
                        {NOTIFICATIONS.slice(0, 8).map((item) => (
                            <div
                                key={item.id}
                                onClick={() => {/* navigate to item.href */}}
                                className={cn(
                                    "px-4 py-3 hover:bg-muted/30 transition-colors cursor-pointer flex gap-3",
                                    !item.read && "bg-[#214079]/5"
                                )}
                            >
                                <div className="w-8 h-8 rounded-lg bg-[#214079]/10 flex items-center justify-center shrink-0 mt-0.5">
                                    <Bell size={13} className="text-[#214079]" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-xs text-foreground leading-relaxed">{item.message}</p>
                                    <p className="text-[10px] text-muted-foreground mt-1">{item.time}</p>
                                </div>
                                {!item.read && (
                                    <div className="w-1.5 h-1.5 rounded-full bg-[#214079] shrink-0 mt-1.5" />
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </PopoverContent>
        </Popover>
    )
}
export default NotificationDialog