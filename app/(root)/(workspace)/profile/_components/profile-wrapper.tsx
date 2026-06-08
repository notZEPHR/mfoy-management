'use client'

import UserUpdateForm from "@/app/(root)/(workspace)/profile/_components/user-update-form";
import { Button } from "@/components/ui/button";
import {ChevronRight, Smartphone , Lock, Key} from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger
} from "@/components/ui/dialog";
import UpdatePasswordForm from "@/app/(root)/(workspace)/profile/_components/update-password-form";

const ProfileWrapper = () => {
    const defaultValues = {
        firstName: "James",
        lastName: "Worthington",
        email: "jamesworthington@gmail.com",
        phone: "0712345678",
        role: "Administrator",
    }
    return (
        <div className="max-w-2xl space-y-4">
            <div className="bg-card border border-border rounded-xl p-6">
                <UserUpdateForm defaultValues={defaultValues}/>
            </div>
            <div className="bg-card border border-border rounded-xl p-6">
                <h3 className="text-sm font-bold text-foreground mb-5">Security</h3>
                <div className="space-y-3">
                    <Dialog>
                        <DialogTrigger
                            render={
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="group flex h-auto w-full bg-card hover:bg-card cursor-pointer items-center justify-between rounded-xl border-border p-4 hover:border-[#C4A84C]/40"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="flex items-center gap-3">
                                            <div className="w-9 h-9 bg-muted rounded-lg flex items-center justify-center">
                                                <Lock size={14} className="text-muted-foreground" />
                                            </div>
                                            <div className="text-left">
                                                <p className="text-sm font-semibold text-foreground">Change password</p>
                                                <p className="text-xs text-muted-foreground">Last changed 3 months ago</p>
                                            </div>
                                        </div>
                                    </div>

                                    <ChevronRight
                                        size={14}
                                        className="text-muted-foreground transition-colors group-hover:text-[#C4A84C]"
                                    />
                                </Button>
                            }
                        />
                        <DialogContent>
                            <DialogHeader className="flex flex-row gap-3 pt-3">
                                <div className="w-10 h-10 bg-[#C4A84C]/15 rounded-xl flex items-center justify-center">
                                    <Lock size={18} className="text-[#C4A84C]" />
                                </div>
                                <div className="leading-2">
                                    <DialogTitle className="font-bold text-lg">Change Password</DialogTitle>
                                    <DialogDescription className="text-[13px]">Update your account password</DialogDescription>
                                </div>
                            </DialogHeader>
                            <UpdatePasswordForm/>
                        </DialogContent>
                    </Dialog>

                    <Button
                        type="button"
                        variant="outline"
                        disabled
                        className="group flex h-auto w-full bg-card hover:bg-card cursor-pointer items-center justify-between rounded-xl border-border p-4 hover:border-[#C4A84C]/40"
                    >
                        <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
                                <Smartphone  size={14} className="text-muted-foreground" />
                            </div>

                            <div className="text-left">
                                <p className="text-sm font-semibold text-foreground">
                                    Two-factor authentication
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    Not enabled
                                </p>
                            </div>
                        </div>

                        <p className="text-lg font-semibold text-muted-foreground">Coming soon</p>
                        <ChevronRight
                            size={14}
                            className="text-muted-foreground transition-colors group-hover:text-[#C4A84C]"
                        />
                    </Button>

                    <Button
                        type="button"
                        variant="outline"
                        disabled
                        className="group flex h-auto w-full bg-card hover:bg-card cursor-pointer items-center justify-between rounded-xl border-border p-4 hover:border-[#C4A84C]/40"
                    >
                        <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
                                <Key size={14} className="text-muted-foreground" />
                            </div>

                            <div className="text-left">
                                <p className="text-sm font-semibold text-foreground">
                                    Passkeys
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    0 passkeys configured
                                </p>
                            </div>
                        </div>

                        <p className="text-lg font-semibold text-muted-foreground">Coming soon</p>
                        <ChevronRight
                            size={14}
                            className="text-muted-foreground transition-colors group-hover:text-[#C4A84C]"
                        />
                    </Button>
                </div>
            </div>
        </div>
    );
}
export default ProfileWrapper
