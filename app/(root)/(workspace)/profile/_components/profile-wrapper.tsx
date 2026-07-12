'use client'

import UserUpdateForm from "./user-update-form";
import { Button } from "@/components/ui/button";
import {ChevronRight, Smartphone , Lock, Key, FingerprintPattern, CheckCircle} from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger
} from "@/components/ui/dialog";
import UpdatePasswordForm from "./update-password-form";
import {useOrg} from "@/lib/context/org-context";
import {ProfileSkeleton} from "@/components/global-skeletons";
import PasskeyForm from "@/app/(root)/(workspace)/profile/_components/passkey-form";
import {useAuth} from "@/lib/context/auth-context";
import {cn, formatTimeAgo} from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import {getPasswordLastChanged, getUserPasskeys, listUserInvitations} from "@/lib/actions/users/queries";
import { useQuery } from "@tanstack/react-query";
import { Passkey } from "@better-auth/passkey";
import {Badge} from "@/components/ui/badge";
import TwoFactorConfigForm from "@/app/(root)/(workspace)/profile/_components/two-factor-config-form";
import { useState } from "react";
import ReceivedInvitationsTab from "@/app/(root)/(workspace)/profile/_components/received-invitations-tab";

const ProfileWrapper = ({ invitationId }: { invitationId?: string }) => {
    const defaultTab = invitationId ? "invitations" : "profile";
    const tabs = ["profile", "invitations"]
    const [tab, setTab] = useState(defaultTab);
    const {isOrgSwitching} = useOrg()
    const {session, isPending} = useAuth()
    const userId = session?.user?.id
    const user = session?.user
    const name = user?.name ?? ""
    const email = user?.email ?? ""
    const phone = user?.phone ?? ""
    const image = user?.image ?? null
    const isTwoFactorEnabled = user?.twoFactorEnabled ?? false

    const defaultValues = {
        name,
        email,
        phone,
        image,
    }

    const {data: passkeys = [], isLoading: passkeysLoading} = useQuery<Passkey[]>({
        queryKey: ["passkeys"],
        queryFn: getUserPasskeys,
        staleTime: Infinity,
        enabled: !!session?.user?.id,
    })

    const {data: lastChanged, isLoading: lastChangedLoading} = useQuery({
        queryKey: ["password-last-changed"],
        queryFn: getPasswordLastChanged,
        staleTime: Infinity,
        enabled: !!session?.user?.id,
    })

    const { data: invitations = [], isLoading } = useQuery({
        queryKey: ["user-invitations", userId],
        queryFn: () => listUserInvitations(),
        enabled: !!userId,
        staleTime: 24 * 60 * 60 * 1000,
    });

    const pendingCount = invitations?.filter((inv) => inv.status === "pending").length ?? 0

    const passkeyCount = passkeys.length

    if (isOrgSwitching) {
        return (
            <ProfileSkeleton />
        )
    }

    return (
        <div className="max-w-2xl">
            <div className="flex gap-1 bg-muted styled-shape rounded-lg p-1 mb-6 w-fit">
                {tabs.map((t) => (
                    <Button
                        key={t}
                        onClick={() => setTab(t)}
                        className={cn(
                            "relative px-4 py-2 styled-shape rounded-lg text-sm font-semibold transition-all capitalize bg-muted cursor-pointer",
                            tab === t ? "bg-card hover:bg-card text-foreground shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        )}
                    >
                        {t}
                        {t === "invitations" && pendingCount > 0 && (
                            <span className="absolute -top-1 -right-1 inline-flex items-center justify-center h-[18px] px-1.5 rounded-full bg-[#214079] text-white text-[10px] font-bold leading-none tabular-nums">
                                {pendingCount > 9 ? "9+" : pendingCount}
                            </span>
                        )}
                    </Button>
                ))}
            </div>
            {tab === "profile" && (
                <div className="max-w-2xl space-y-4">
                    <div className="bg-card shadow-md styled-shape rounded-lg p-6">
                        <UserUpdateForm defaultValues={defaultValues} isLoading={isPending}/>
                    </div>
                    <div className="bg-card shadow-md styled-shape rounded-lg p-6">
                        <h3 className="text-sm font-bold text-foreground mb-5">Security</h3>
                        <div className="space-y-3">
                            <Dialog>
                                <DialogTrigger
                                    render={
                                        <Button
                                            disabled={isPending || lastChangedLoading}
                                            type="button"
                                            variant="ghost"
                                            className="group flex h-auto w-full bg-card hover:bg-card cursor-pointer items-center justify-between styled-shape rounded-lg shadow-md p-4 transition-all active:scale-95 active:translate-y-0.5 active:shadow-sm"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-9 h-9 bg-muted styled-shape rounded-lg flex items-center justify-center">
                                                        <Lock size={14} className="text-muted-foreground" />
                                                    </div>
                                                    <div className="text-left">
                                                        <p className="text-sm font-semibold text-foreground">Change password</p>
                                                        {lastChangedLoading ? (
                                                            <Skeleton className="h-2 w-25 mt-1"/>
                                                        ) : (
                                                            <p className="text-xs text-muted-foreground">
                                                                {lastChanged
                                                                    ? `Last changed ${formatTimeAgo(lastChanged)}`
                                                                    : "Never changed"
                                                                }
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            <ChevronRight
                                                size={14}
                                                className="text-muted-foreground transition-colors group-hover:text-[#214079]"
                                            />
                                        </Button>
                                    }
                                />
                                <DialogContent className="styled-shape rounded-lg">
                                    <DialogHeader className="flex flex-row gap-3 pt-3">
                                        <div className="w-10 h-10 bg-[#214079]/15 styled-shape rounded-lg flex items-center justify-center">
                                            <Lock size={18} className="text-[#214079]" />
                                        </div>
                                        <div className="leading-2">
                                            <DialogTitle className="font-bold text-lg">Change Password</DialogTitle>
                                            <DialogDescription className="text-[13px]">Update your account password</DialogDescription>
                                        </div>
                                    </DialogHeader>
                                    <UpdatePasswordForm/>
                                </DialogContent>
                            </Dialog>
                            <Dialog>
                                <DialogTrigger
                                    render={
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            disabled={isPending}
                                            className="group flex h-auto w-full bg-card hover:bg-card cursor-pointer items-center justify-between styled-shape rounded-lg shadow-md p-4 transition-all active:scale-95 active:translate-y-0.5 active:shadow-sm"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="flex h-9 w-9 items-center justify-center styled-shape rounded-lg bg-muted">
                                                    <Smartphone  size={14} className="text-muted-foreground" />
                                                </div>

                                                <div className="text-left">
                                                    <p className="text-sm font-semibold text-foreground">
                                                        Two-factor authentication
                                                    </p>
                                                    <p className="text-xs text-muted-foreground">
                                                        {isTwoFactorEnabled ? "Enabled" : "Not enabled"}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-5">
                                                {isTwoFactorEnabled && <Badge className="bg-emerald-500/10 text-emerald-600"><CheckCircle size={9} />Active</Badge>}
                                                <ChevronRight
                                                    size={14}
                                                    className="text-muted-foreground transition-colors group-hover:text-[#214079]"
                                                />
                                            </div>
                                        </Button>
                                    }
                                />
                                <DialogContent className="styled-shape rounded-lg">
                                    <DialogHeader className="flex flex-row gap-3 pt-3">
                                        <div className="w-10 h-10 bg-[#214079]/15 styled-shape rounded-lg flex items-center justify-center">
                                            <Smartphone size={18} className="text-[#214079]" />
                                        </div>
                                        <div className="leading-2">
                                            <DialogTitle className="font-bold text-lg">Two-Factor Authentication</DialogTitle>
                                            <DialogDescription className="text-[13px]">Secure your account with 2FA</DialogDescription>
                                        </div>
                                    </DialogHeader>
                                    {isTwoFactorEnabled ? (
                                        <div className="bg-emerald-500/10 border border-emerald-500/20 styled-shape rounded-lg p-4 flex items-start gap-3">
                                            <CheckCircle size={18} className="text-emerald-500 shrink-0 mt-0.5" />
                                            <div>
                                                <p className="text-sm font-semibold text-foreground mb-1">2FA is enabled</p>
                                                <p className="text-xs text-muted-foreground">Your account is protected with two-factor authentication</p>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="bg-muted/30 shadow-md styled-shape rounded-lg p-4">
                                            <p className="text-xs text-foreground font-semibold mb-2">Setup Instructions:</p>
                                            <ol className="text-xs text-muted-foreground space-y-1.5 list-decimal list-inside">
                                                <li>Download an authenticator app (Google Authenticator, Authy, etc.)</li>
                                                <li>Scan the QR code below with your app</li>
                                                <li>Enter the 6-digit code to verify</li>
                                            </ol>
                                        </div>
                                    )}
                                    <TwoFactorConfigForm isEnabled={isTwoFactorEnabled}/>
                                </DialogContent>
                            </Dialog>
                            <Dialog>
                                <DialogTrigger
                                    render={
                                        <Button
                                            disabled={isPending || passkeysLoading}
                                            type="button"
                                            variant="ghost"
                                            className="group flex h-auto w-full bg-card hover:bg-card cursor-pointer items-center justify-between styled-shape rounded-lg shadow-md p-4 transition-all active:scale-95 active:translate-y-0.5 active:shadow-sm"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="flex h-9 w-9 items-center justify-center styled-shape rounded-lg bg-muted">
                                                    <Key size={14} className="text-muted-foreground" />
                                                </div>

                                                <div className="text-left">
                                                    <p className="text-sm font-semibold text-foreground">
                                                        Passkeys
                                                    </p>
                                                    {passkeysLoading ? (
                                                        <Skeleton className="h-2 w-25 mt-1"/>
                                                    ) : (
                                                        <p className="text-xs text-muted-foreground">
                                                            {passkeyCount} passkeys configured
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                            <ChevronRight
                                                size={14}
                                                className="text-muted-foreground transition-colors group-hover:text-[#214079]"
                                            />
                                        </Button>
                                    }
                                />
                                <DialogContent className="styled-shape rounded-lg">
                                    <DialogHeader className="flex flex-row gap-3 pt-3">
                                        <div className="w-10 h-10 bg-[#214079]/15 styled-shape rounded-lg flex items-center justify-center">
                                            <FingerprintPattern size={18} className="text-[#214079]" />
                                        </div>
                                        <div className="leading-2">
                                            <DialogTitle className="font-bold text-lg">Manage Passkeys</DialogTitle>
                                            <DialogDescription className="text-[13px]">Sign in without passwords</DialogDescription>
                                        </div>
                                    </DialogHeader>
                                    <div className="bg-muted/30 shadow-md styled-shape rounded-lg p-4">
                                        <p className="text-xs text-foreground font-semibold mb-2">What are passkeys?</p>
                                        <p className="text-xs text-muted-foreground leading-relaxed">
                                            Passkeys are a safer and easier alternative to passwords. They use biometric authentication (Face ID, Touch ID, or fingerprint) to sign you in.
                                        </p>
                                    </div>
                                    <PasskeyForm passkeys={passkeys}/>
                                </DialogContent>
                            </Dialog>
                        </div>
                    </div>
                </div>
            )}
            {tab === "invitations" && <ReceivedInvitationsTab invitations={invitations} isLoading={isLoading} />}
        </div>
    );
}
export default ProfileWrapper
