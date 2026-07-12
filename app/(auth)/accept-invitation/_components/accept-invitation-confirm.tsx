'use client'

import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Briefcase, Shield, Clock, Check } from "lucide-react";
import { useNetwork } from "@/components/providers/network-provider";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { authClient } from "@/lib/auth/auth-client";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {dismissInvitationNotifications} from "@/lib/actions/notifications/mutations";
import {Roles} from "@/types/utils";

type AcceptInvitationConfirmProps = {
    invitationId: string;
    organizationId: string;
    orgName: string;
    role: string;
    position?: string;
    inviterName?: string;
    expiry: { urgent?: boolean; label?: string };
};

const AcceptInvitationConfirm = ({
                                     invitationId,
                                     organizationId,
                                     orgName,
                                     role,
                                     position,
                                     inviterName,
                                     expiry,
                                 }: AcceptInvitationConfirmProps) => {
    const { isOnline } = useNetwork();
    const { push } = useRouter();
    const queryClient = useQueryClient();

    const { mutate: accept, isPending } = useMutation({
        mutationFn: async () => {
            const { data, error } = await authClient.organization.acceptInvitation({ invitationId });
            if (error) throw new Error(error.message || "Failed to accept invitation");
            return data;
        },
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
                    toast.success(`Welcome to ${orgName}!`);
                    queryClient.invalidateQueries({ queryKey: ["notifications"] });
                    push("/")
                }
            })
        },
        onError: (error: any) => {
            toast.error(error.message || "Failed to accept invitation");
        },
    });

    return (
        <main className="min-h-screen flex items-center justify-center bg-background px-8 py-12">
            <div className="w-full max-w-md">
                <div className="flex items-center justify-start mb-8">
                    <Image
                        src="/logo.png"
                        alt="Archispace Logo"
                        className="object-cover w-16 h-16"
                        width={1000}
                        height={1200}
                    />
                </div>

                <p className="text-[10px] font-bold text-[#214079] uppercase tracking-widest mb-3">
                    You&#39;re invited
                </p>
                <h1
                    className="text-3xl font-bold text-foreground mb-1 tracking-tight"
                    style={{ fontFamily: "var(--font-display)" }}
                >
                    Join {orgName}
                </h1>
                <p className="text-muted-foreground text-sm mb-8">
                    {inviterName
                        ? `${inviterName} invited you to join the team.`
                        : "You've been invited to join the team."}
                </p>

                <div className="bg-card shadow-md styled-shape rounded-lg p-6 mb-4">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                        Your role
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 styled-shape rounded-lg bg-[#214079]/10 text-[#214079] text-xs font-semibold capitalize">
                            <Shield className="h-3.5 w-3.5" />
                            {role}
                        </span>
                        {position && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 styled-shape rounded-lg bg-[#214079]/10 text-[#214079] text-xs font-semibold capitalize">
                                <Briefcase className="h-3.5 w-3.5" />
                                {position}
                            </span>
                        )}
                    </div>
                </div>

                {expiry.label && (
                    <div
                        className={`flex items-center gap-1.5 text-xs mb-8 ${
                            expiry.urgent ? "text-amber-600" : "text-muted-foreground"
                        }`}
                    >
                        <Clock className="h-3.5 w-3.5" />
                        <span>{expiry.label}</span>
                    </div>
                )}

                <Button
                    type="button"
                    onClick={() => accept()}
                    disabled={isPending || !isOnline}
                    className="flex gap-2 items-center justify-center w-full py-5 bg-[#214079] hover:bg-[#1A3260] text-white font-bold styled-shape rounded-lg text-sm transition-colors shadow-md shadow-[#214079]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 active:translate-y-0.5 active:shadow-sm"
                >
                    {isPending ? (
                        <Spinner className="h-5 w-5" />
                    ) : (
                        <>
                            <Check className="h-4 w-4" />
                            Accept and join {orgName}
                        </>
                    )}
                </Button>

                {!isOnline && (
                    <p className="text-xs text-yellow-600 font-medium mt-3 text-center">
                        You must be online to perform this action
                    </p>
                )}

                <p className="mt-7 text-center text-sm text-muted-foreground">
                    Not you?{" "}
                    <Link
                        href="/sign-in"
                        className="text-[#214079] hover:text-[#3D5A8B] font-semibold transition-colors"
                    >
                        Sign in with a different account
                    </Link>
                </p>
            </div>
        </main>
    );
};

export default AcceptInvitationConfirm;