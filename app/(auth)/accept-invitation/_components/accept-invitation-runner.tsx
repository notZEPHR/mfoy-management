"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { toast } from "sonner";
import { Spinner } from "@/components/ui/spinner";
import { authClient } from "@/lib/auth/auth-client";
import {Roles} from "@/types/utils";
import {dismissInvitationNotifications} from "@/lib/actions/notifications/mutations";

const AcceptInvitationRunner = ({ invitationId, organizationId, role }: { invitationId: string, organizationId: string, role: string }) => {
    const { push } = useRouter();
    const ran = useRef(false);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        if (ran.current) return;
        ran.current = true;

        (async () => {
            await authClient.organization.acceptInvitation(
                { invitationId },
                {
                    onSuccess: async () => {
                        try {
                            await dismissInvitationNotifications(role as Roles);
                        } catch (err) {
                            console.error("Failed to dismiss invitation notification", err);
                        }
                        await authClient.organization.setActive({
                            organizationId
                        }, {
                            onError: (error) => {
                                toast.error(error.error.message || "Failed to set active organization")
                                push("/")
                            },
                            onSuccess: () => {
                                toast.success("Welcome to the team!");
                                push("/")
                            }
                        })
                    },
                    onError: (error) => {
                        toast.error(error.error?.message || "Couldn't accept the invitation.");
                        setFailed(true);
                    },
                },
            );
        })();
    }, [invitationId, push, organizationId]);

    return (
        <main className="min-h-screen flex flex-col items-center justify-center bg-background px-8">
            <Image src="/logo.png" alt="Archispace" width={64} height={64} className="w-16 h-16 mb-6" />
            {!failed ? (
                <>
                    <Spinner className="h-6 w-6 mb-4" />
                    <p className="text-sm text-muted-foreground">Joining your organization…</p>
                </>
            ) : (
                <div className="text-center">
                    <p className="text-sm font-bold text-foreground mb-1">We couldn&#39;t accept this invitation</p>
                    <p className="text-xs text-muted-foreground mb-5">It may have expired or already been used.</p>
                    <button
                        onClick={() => push("/profile")}
                        className="px-4 py-2.5 bg-[#214079] hover:bg-[#1A3260] text-white font-bold styled-shape rounded-lg text-sm transition-colors cursor-pointer active:scale-95"
                    >
                        Go to my invitations
                    </button>
                </div>
            )}
        </main>
    );
};

export default AcceptInvitationRunner;