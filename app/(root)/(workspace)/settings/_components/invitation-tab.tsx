import { useState } from 'react'
import {useNetwork} from "@/components/providers/network-provider";
import {useOrg} from "@/lib/context/org-context";
import {useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {listOrganizationInvitations} from "@/lib/actions/organization/queries";
import { toast } from "sonner";
import {resendInvitationMember} from "@/lib/actions/users/mutations";
import { cancelInvitation } from "@/lib/actions/organization/mutations";
import {Skeleton} from "@/components/ui/skeleton";
import {getAvatarFallback, getExpiryStatus} from "@/lib/utils";
import {Button} from "@/components/ui/button";
import {Spinner} from "@/components/ui/spinner";
import {Mail, Send, X } from "lucide-react";
import {Roles} from "@/types/utils";

const InvitationTab = () => {
    const { activeOrganization, role: userRole } = useOrg();
    const { isOnline } = useNetwork();
    const queryClient = useQueryClient();
    const orgId = activeOrganization?.id;

    const [cancelId, setCancelId] = useState<string | null>(null);
    const [resendId, setResendId] = useState<string | null>(null);

    const canManage = userRole === "owner" || userRole === "admin";

    const { data: invitations, isLoading } = useQuery({
        queryKey: ["invitations", orgId],
        queryFn: () => listOrganizationInvitations(userRole as Roles),
        enabled: !!orgId && canManage,
        staleTime: 24 * 60 * 60 * 1000,
    });

    const { mutate: resend } = useMutation({
        mutationFn: ({ email, role }: { email: string; role: string | null }) =>
            resendInvitationMember(userRole as Roles, email, role),
        onMutate: ({ email }) => {
            setResendId(email)
            const toastId = toast.loading(`Resending invitation to ${email}...`);
            return {toastId}
        },
        onSuccess: (_data, _values, context) => {
            toast.dismiss(context?.toastId)
            toast.success("Invitation resent");
            queryClient.invalidateQueries({ queryKey: ["invitations", orgId] });
        },
        onError: (error, _values, context) => {
            toast.dismiss(context?.toastId)
            toast.error(error.message || "Failed to resend invitation")
        },
        onSettled: () => setResendId(null),
    });

    const { mutate: cancel } = useMutation({
        mutationFn: (invitationId: string) => cancelInvitation(invitationId, userRole as Roles),
        onMutate: (invitationId) => {
            setCancelId(invitationId)
            const toastId = toast.loading("Cancelling invitation...");
            return {toastId}
        },
        onSuccess: (_data, _values, context) => {
            toast.dismiss(context?.toastId)
            toast.success("Invitation cancelled");
            queryClient.invalidateQueries({ queryKey: ["invitations", orgId] });
            queryClient.invalidateQueries({ queryKey: ["staff", orgId] });
        },
        onError: (error, _values, context) => {
            toast.dismiss(context?.toastId)
            toast.error(error.message || "Failed to cancel invitation")
        },
        onSettled: () => setCancelId(null),
    });

    if (!canManage) {
        return (
            <div className="bg-card shadow-md styled-shape rounded-lg p-8 text-center">
                <p className="text-sm text-muted-foreground">You don&#39;t have access to manage invitations.</p>
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className="bg-card shadow-md styled-shape rounded-lg p-6 divide-y divide-border">
                {[0, 1, 2].map((i) => (
                    <div key={i} className="flex items-center gap-3 py-3.5 first:pt-0 last:pb-0">
                        <Skeleton className="h-9 w-9 rounded-lg" />
                        <div className="flex-1 space-y-2">
                            <Skeleton className="styled-shape round-lg h-3.5 w-48" />
                            <Skeleton className="styled-shape round-lg h-3 w-28" />
                        </div>
                        <Skeleton className="h-7 w-20 rounded-lg" />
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
                <p className="text-sm font-bold text-foreground mb-1">No pending invitations</p>
                <p className="text-xs text-muted-foreground">Invitations you send will appear here until they&#39;re accepted.</p>
            </div>
        );
    }

    return (
        <div className="bg-card shadow-md styled-shape rounded-lg p-6">
            <div className="mb-4">
                <h3 className="text-sm font-bold text-foreground mb-1">Pending invitations</h3>
                <p className="text-xs text-muted-foreground">People you&#39;ve invited who haven&#39;t joined yet.</p>
            </div>
            <div className="divide-y divide-border">
                {invitations.map((inv) => {
                    const expiry = getExpiryStatus(inv.expiresAt);
                    const isResending = resendId === inv.email;
                    const isCancelling = cancelId === inv.id;
                    const busy = isResending || isCancelling || !isOnline;

                    return (
                        <div key={inv.id} className="flex items-center gap-3 py-3.5 first:pt-0 last:pb-0">
                            <div className="w-9 h-9 styled-shape rounded-lg bg-[#214079]/10 flex items-center justify-center shrink-0">
                                <span className="text-[11px] font-bold text-[#214079] uppercase">{getAvatarFallback(inv.email)}</span>
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm text-foreground truncate">{inv.email}</p>
                                <p className={`text-xs capitalize ${expiry.urgent || expiry.expired ? "text-amber-600" : "text-muted-foreground"}`}>
                                    {inv.role} · {expiry.label}
                                </p>
                            </div>
                            <Button
                                title="Resend invitation"
                                onClick={() => resend({ email: inv.email, role: inv.role })}
                                disabled={busy}
                                className="h-8 px-2.5 flex items-center gap-1.5 styled-shape rounded-lg shadow-sm bg-card hover:bg-muted text-xs font-semibold text-foreground cursor-pointer disabled:opacity-50 active:scale-95"
                            >
                                {isResending ? <Spinner className="h-3.5 w-3.5" /> : <><Send size={11} /> Resend</>}
                            </Button>
                            <Button
                                title="Cancel invitation"
                                onClick={() => cancel(inv.id)}
                                disabled={busy}
                                className="h-8 w-8 flex items-center justify-center styled-shape rounded-lg shadow-sm bg-card hover:bg-red-500/8 text-red-500 cursor-pointer disabled:opacity-50 active:scale-95"
                            >
                                {isCancelling ? <Spinner className="h-3.5 w-3.5" /> : <X size={13} />}
                            </Button>
                        </div>
                    );
                })}
            </div>
            {!isOnline && (
                <p className="text-xs text-yellow-600 font-medium mt-4">You must be online to manage invitations.</p>
            )}
        </div>
    )
}
export default InvitationTab
