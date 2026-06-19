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
import {formatTimeAgo, getAvatarFallback} from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import {getPasswordLastChanged, getUserPasskeys} from "@/lib/actions/users/queries";
import { useQuery } from "@tanstack/react-query";
import { Passkey } from "@better-auth/passkey";
import {Badge} from "@/components/ui/badge";
import TwoFactorConfigForm from "@/app/(root)/(workspace)/profile/_components/two-factor-config-form";

const ProfileWrapper = () => {
    const {isOrgSwitching} = useOrg()
    const {session, isPending} = useAuth()
    const user = session?.user
    const name = user?.name ?? ""
    const email = user?.email ?? ""
    const phone = user?.phone ?? ""
    const isTwoFactorEnabled = user?.twoFactorEnabled ?? false

    const defaultValues = {
        name,
        email,
        phone,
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

    const passkeyCount = passkeys.length

    if (isOrgSwitching) {
        return (
            <ProfileSkeleton />
        )
    }

    return (
        <div className="max-w-2xl space-y-4">
            <div className="bg-card shadow-md styled-shape rounded-lg p-6">
                {isPending ? (
                    <div className="flex items-center gap-4 mb-7">
                        <Skeleton className="h-20 w-20 styled-shape rounded-lg"/>
                        <div className="space-y-2">
                            <Skeleton className="h-4 w-40" />
                            <Skeleton className="h-4 w-30" />
                        </div>
                    </div>
                ) : (
                    <div className="flex items-center gap-4 mb-7">
                        <div className="flex items-center justify-center h-20 w-20 bg-muted styled-shape rounded-lg shadow-md">
                            <span className="text-center text-3xl font-bold">{getAvatarFallback(name)}</span>
                        </div>
                        <div>
                            <p className="font-bold text-foreground text-base">{name}</p>
                            <p className="text-sm text-muted-foreground mb-1.5">{email}</p>
                        </div>
                    </div>
                )}
                <UserUpdateForm defaultValues={defaultValues}/>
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
    );
}
export default ProfileWrapper
