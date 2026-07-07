'use client'

import {Button} from "@/components/ui/button";
import {Bell} from "lucide-react";
import {Popover, PopoverContent, PopoverTrigger} from "@/components/ui/popover";
import {cn, formatTimeAgo} from "@/lib/utils";
import {
    clearNotifications,
    markAllNotificationsAsRead,
    markNotificationAsRead
} from "@/lib/actions/notifications/mutations";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {listNotifications} from "@/lib/actions/notifications/queries";
import {Notification, Roles} from "@/types/utils";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {useOrg} from "@/lib/context/org-context";
import { Route } from "next";

const NotificationDialog = ({ orgId, isOrgLoading }: { orgId?: string, isOrgLoading?: boolean }) => {
    const {role} = useOrg()
    const {push} = useRouter()
    const [open, setOpen] = useState<boolean>(false)

    const queryKey = ['notifications', orgId]
    const {data: notifications = [], isLoading: loadingNotifications} = useQuery({
        queryKey,
        queryFn: listNotifications,
        enabled: !!orgId,
        staleTime: 5 * 60 * 1000,
    })

    const isLoading = isOrgLoading || loadingNotifications
    const hasUnread = notifications.some(n => !n.read)

    const queryClient = useQueryClient()
    const {mutate: markAsRead} = useMutation({
        mutationKey: ['mark-as-read', orgId],
        mutationFn: (id: string) => markNotificationAsRead(id, role as Roles),
        onMutate: async (id) => {
            await queryClient.cancelQueries({ queryKey })
            const previous = queryClient.getQueryData<Notification[]>(queryKey)
            queryClient.setQueryData<Notification[]>(queryKey, (old) =>
                (old ?? []).map((n) => (n.id === id ? { ...n, read: true } : n))
            )
            return { previous }
        },
        onError: (_err, _id, context) => {
            if (context?.previous) queryClient.setQueryData(queryKey, context.previous)
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey })
        },
    })

    const {mutate: markAllAsRead} = useMutation({
        mutationKey: ['mark-all-as-read', orgId],
        mutationFn: () => markAllNotificationsAsRead(role as Roles),
        onMutate: async () => {
            await queryClient.cancelQueries({ queryKey })
            const previous = queryClient.getQueryData<Notification[]>(queryKey)
            queryClient.setQueryData<Notification[]>(queryKey, (old) =>
                (old ?? []).map((n) => ({ ...n, read: true }))
            )
            return { previous }
        },
        onError: (_err, _vars, context) => {
            if (context?.previous) queryClient.setQueryData(queryKey, context.previous)
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey })
        },
    })

    const {mutate: clearAllNotifications} = useMutation({
        mutationKey: ['clear-all-notifications', orgId],
        mutationFn: () => clearNotifications(role as Roles),
        onMutate: async () => {
            await queryClient.cancelQueries({ queryKey })
            const previous = queryClient.getQueryData<Notification[]>(queryKey)
            queryClient.setQueryData<Notification[]>(queryKey, [])
            return { previous }
        },
        onError: (_err, _vars, context) => {
            if (context?.previous) queryClient.setQueryData(queryKey, context.previous)
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey })
        },
    })

    const onNotificationClick = (item: Notification) => {
        if (!item.read) markAsRead(item.id)
        push(`${item.href}` as Route)
        setOpen(false)
    }

    return (
        <Popover open={open} onOpenChange={setOpen}>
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
                sideOffset={11}
                className="w-80 p-0 styled-shape rounded-lg shadow-2xl bg-popover overflow-hidden"
            >
                <div className="px-4 py-3 border border-b flex items-center justify-between">
                    <p className="text-sm font-semibold text-foreground">Notifications</p>
                    <div className="flex items-center gap-3">
                        {hasUnread && (
                            <Button
                                onClick={() => markAllAsRead()}
                                variant="ghost"
                                size="sm"
                                className="text-xs text-[#214079] font-semibold hover:text-[#3D5A8B] hover:bg-transparent cursor-pointer h-auto p-0"
                            >
                                Mark all read
                            </Button>
                        )}
                        {notifications.length > 0 && (
                            <Button
                                onClick={() => clearAllNotifications()}
                                variant="ghost"
                                size="sm"
                                className="text-xs text-muted-foreground font-semibold hover:text-foreground hover:bg-transparent cursor-pointer h-auto p-0"
                            >
                                Clear all
                            </Button>
                        )}
                    </div>
                </div>

                {isLoading ? (
                    <div className="divide-y divide-border">
                        {Array.from({ length: 5 }).map((_, i) => (
                            <div key={i} className="px-4 py-3 flex gap-3">
                                <div className="w-8 h-8 rounded-lg bg-muted animate-pulse shrink-0 mt-0.5" />
                                <div className="flex-1 min-w-0 space-y-2">
                                    <div className="h-3 w-full bg-muted rounded animate-pulse" />
                                    <div className="h-2.5 w-16 bg-muted rounded animate-pulse" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : notifications.length === 0 ? (
                    <div className="px-4 py-10 text-center">
                        <Bell size={34} className="text-muted-foreground/40 mx-auto mb-2" />
                        <p className="text-sm text-muted-foreground">No notifications yet</p>
                    </div>
                ) : (
                    <div className="max-h-70 overflow-y-auto divide-y divide-border">
                        {notifications.slice(0, 8).map((item) => (
                            <div
                                key={item.id}
                                onClick={() => onNotificationClick(item)}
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
                                    <p className="text-[10px] text-muted-foreground mt-1">{formatTimeAgo(item.time)}</p>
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