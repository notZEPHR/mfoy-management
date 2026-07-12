"use client";

import { useState } from "react";
// import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/context/auth-context";
import { useNetwork } from "@/components/providers/network-provider";
import { getAvatarFallback, getExpiryStatus } from "@/lib/utils";
import { authClient } from "@/lib/auth/auth-client";
// import {listUserInvitations} from "@/lib/actions/users/queries";
import {useOrg} from "@/lib/context/org-context";
import {dismissInvitationNotifications} from "@/lib/actions/notifications/mutations";
import {Roles} from "@/types/utils";

type Invitation = {
    id: string;
    role: string | null;
    status: string;
    expiresAt: Date;
    organizationName: string | null;
    inviterName: string | null;
};

const ReceivedInvitationsTab = ({ invitations, isLoading }: { invitations: Invitation[], isLoading?: boolean }) => {
    const { session } = useAuth();
    const { isOnline } = useNetwork();
    const { refetchOrganizations, role } = useOrg();
    const queryClient = useQueryClient();
    const userId = session?.user?.id;

    const [acceptId, setAcceptId] = useState<string | null>(null);
    const [declineId, setDeclineId] = useState<string | null>(null);

    // const { data: invitations, isLoading } = useQuery({
    //     queryKey: ["user-invitations", userId],
    //     queryFn: () => listUserInvitations(),
    //     enabled: !!userId,
    //     staleTime: 24 * 60 * 60 * 1000,
    // });

    const { mutate: accept } = useMutation({
        mutationFn: async (invitationId: string) => {
            const { data, error } = await authClient.organization.acceptInvitation({ invitationId })
            if (error) throw new Error(error.message || "Failed to accept invitation")
            return data
        },
        onMutate: (invitationId) => {
            setAcceptId(invitationId);
            const toastId = toast.loading("Accepting invitation...");
            return { toastId };
        },
        onSuccess: async (_data, _values, context) => {
            try {
                await dismissInvitationNotifications(role as Roles)
            } catch (err) {
                console.error("Failed to dismiss invitation notification", err)
            }
            refetchOrganizations()
            toast.dismiss(context?.toastId);
            toast.success("Invitation accepted. Welcome aboard!");
            queryClient.invalidateQueries({ queryKey: ["user-invitations", userId] });
            queryClient.invalidateQueries({ queryKey: ["notifications"] })
        },
        onError: (error: any, _values, context) => {
            toast.dismiss(context?.toastId);
            toast.error(error.message || "Failed to accept invitation");
        },
        onSettled: () => setAcceptId(null),
    });

    const { mutate: decline } = useMutation({
        mutationFn: async (invitationId: string) => {
            const { data, error } = await authClient.organization.rejectInvitation({ invitationId })
            if (error) throw new Error(error.message || "Failed to reject invitation")
            return data
        },
        onMutate: (invitationId) => {
            setDeclineId(invitationId);
            const toastId = toast.loading("Declining invitation...");
            return { toastId };
        },
        onSuccess: async (_data, _id, context) => {
            try {
                await dismissInvitationNotifications(role as Roles)
            } catch (err) {
                console.error("Failed to dismiss invitation notification", err)
            }
            toast.dismiss(context?.toastId);
            toast.success("Invitation declined");
            queryClient.invalidateQueries({ queryKey: ["user-invitations", userId] });
            queryClient.invalidateQueries({ queryKey: ["notifications"] })
        },
        onError: (error: any, _id, context) => {
            toast.dismiss(context?.toastId);
            toast.error(error.message || "Failed to decline invitation");
        },
        onSettled: () => setDeclineId(null),
    });

    if (isLoading) {
        return (
            <div className="space-y-2.5">
                {[0, 1].map((i) => (
                    <div key={i} className="bg-card shadow-md styled-shape rounded-lg p-4">
                        <div className="flex items-center gap-3 mb-3">
                            <Skeleton className="h-9 w-9 rounded-lg" />
                            <div className="flex-1 space-y-2">
                                <Skeleton className="h-4 w-32" />
                                <Skeleton className="h-3 w-52" />
                            </div>
                        </div>
                        <Skeleton className="h-9 w-full rounded-lg" />
                    </div>
                ))}
            </div>
        );
    }

    if (!invitations || invitations.length === 0) {
        return (
            <div className="bg-card shadow-md styled-shape rounded-lg p-8 text-center">
                <div className="w-11 h-11 mx-auto mb-3 styled-shape rounded-lg bg-muted flex items-center justify-center">
                    <Mail className="h-5 w-5 text-muted-foreground" />
                </div>
                <p className="text-sm font-bold text-foreground mb-1">No invitations</p>
                <p className="text-xs text-muted-foreground">When an organization invites you, it&#39;ll show up here.</p>
            </div>
        );
    }

    return (
        <div className="space-y-2.5">
            {invitations.map((inv) => {
                const expiry = getExpiryStatus(inv.expiresAt);
                const isAccepting = acceptId === inv.id;
                const isDeclining = declineId === inv.id;
                const busy = isAccepting || isDeclining || !isOnline;

                return (
                    <div key={inv.id} className="bg-card shadow-md styled-shape rounded-lg p-4">
                        <div className="flex items-center gap-3 mb-3">
                            <div className="w-9 h-9 styled-shape rounded-lg bg-[#214079] flex items-center justify-center shrink-0">
                                <span className="text-[11px] font-bold text-white uppercase">{getAvatarFallback(inv.organizationName ?? "")}</span>
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-bold text-foreground truncate capitalize">{inv.organizationName}</p>
                                <p className={`text-xs ${expiry.urgent || expiry.expired ? "text-amber-600" : "text-muted-foreground"}`}>
                                    Invited by <span className="capitalize">{inv.inviterName}</span> as <span className="capitalize">{inv.role}</span> · {expiry.label}
                                </p>
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <Button
                                onClick={() => accept(inv.id)}
                                disabled={busy}
                                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-[#214079] hover:bg-[#1A3260] text-white font-bold styled-shape rounded-lg text-sm transition-colors cursor-pointer disabled:opacity-50 active:scale-95"
                            >
                                {isAccepting ? <Spinner className="h-4 w-4" /> : <><Check size={14} /> Accept</>}
                            </Button>
                            <Button
                                onClick={() => decline(inv.id)}
                                disabled={busy}
                                variant="ghost"
                                className="px-4 py-2.5 text-muted-foreground hover:text-foreground hover:bg-muted font-semibold styled-shape rounded-lg text-sm cursor-pointer disabled:opacity-50 active:scale-95"
                            >
                                {isDeclining ? <Spinner className="h-4 w-4" /> : "Decline"}
                            </Button>
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

export default ReceivedInvitationsTab;