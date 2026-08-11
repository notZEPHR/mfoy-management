'use client'

import {useState} from 'react'
import {cn} from "@/lib/utils";
import SwitchSetting from "@/components/switch-setting";
import {NOTIFICATION_SETTINGS} from "@/constants/utils";
import {Button} from "@/components/ui/button";
import GeneralSettingForm from "@/app/(root)/(workspace)/settings/_components/general-setting-form";
import {useOrg} from "@/lib/context/org-context";
import {SettingSkeleton} from "@/components/global-skeletons";
import {Skeleton} from "@/components/ui/skeleton";
import {useAuth} from "@/lib/context/auth-context";
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger
} from "@/components/ui/alert-dialog";
import {useNetwork} from "@/components/providers/network-provider";
import {authClient} from "@/lib/auth/auth-client";
import { toast } from "sonner";
import {Spinner} from "@/components/ui/spinner";
import {useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {getNotificationSettingsAction} from "@/lib/actions/notification-settings/queries";
import {toggleNotificationSetting} from "@/lib/actions/notification-settings/mutations";
import {NotificationSettings} from "@/types/utils";
import InvitationTab from "@/app/(root)/(workspace)/settings/_components/invitation-tab";
import InvoiceSettingsTab from "@/app/(root)/(workspace)/settings/_components/invoice-settings-tab";



const SettingsWrapper = () => {
    const [tab, setTab] = useState("general");
    const [deletingOrg, setDeletingOrg] = useState(false);
    const [open, setOpen] = useState(false);
    const {isOrgSwitching, activeOrganization, organizations, setActiveOrganization, role} = useOrg()
    // Invoices are hardware-only, so the invoice settings tab only shows there.
    const tabs = ["general", ...(activeOrganization?.type === "hardware" ? ["invoices"] : []), "notifications", "invitations"];
    const {isPending, session} = useAuth()
    const {isOnline} = useNetwork()

    const userId = session?.user.id
    const orgId = activeOrganization?.id

    const {data: savedSettings, isLoading} = useQuery({
        queryKey: ["notification-settings", orgId, userId],
        queryFn: () => getNotificationSettingsAction(),
        enabled: !!userId && !!orgId,
        staleTime: Infinity,
    })

    const settings = NOTIFICATION_SETTINGS.map((s) => ({
        ...s,
        enabled: savedSettings?.find((r) => r.key === s.key) ?.enabled ?? true
    }))

    const queryClient = useQueryClient()
    const { mutate: toggle } = useMutation({
        mutationKey: ["toggle-notification-settings", orgId, userId],
        mutationFn: ({ key, enabled }: { key: NotificationSettings, enabled: boolean }) => toggleNotificationSetting(key, enabled),
        onMutate: async ({ key, enabled }) => {
            await queryClient.cancelQueries({ queryKey: ["notification-settings", orgId, userId] })
            const previous = queryClient.getQueryData(["notification-settings", orgId, userId])

            queryClient.setQueryData(["notification-settings", orgId, userId], (old: any) => {
                const rows = old ?? []
                const exists = rows.find((r: any) => r.key === key)
                return exists
                    ? rows.map((r: any) => (r.key === key ? { ...r, enabled } : r))
                    : [...rows, { key, enabled }]
            })

            return { previous }
        },
        onError: (_err, _vars, context) => {
            queryClient.setQueryData(["notification-settings", orgId, userId], context?.previous)
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ["notification-settings", orgId, userId] })
        },
    })

    const handleToggle = (key: NotificationSettings, value: boolean) => {
        toggle({ key, enabled: value })
    }

    const handleDeleteOrg = async (orgId?: string) => {
        if (!orgId) return toast.error("Organization ID required")
        if (role !== "owner") return toast.error("You must be an owner of the organization to delete it.")

        const remaining = organizations.filter(org => org.id !== orgId)

        if (remaining.length === 0) {
            return toast.error("You can't delete your only organization. Create another first, or delete your account.")
        }
        const [newActiveOrg] = remaining

        if (!newActiveOrg) {
            return toast.error("No organization available to switch to.")
        }

        setDeletingOrg(true)
        const id = toast.loading("Deleting organization...")

        await authClient.organization.delete({
            organizationId: orgId,
        }, {
            onError: (error: any) => {
                setDeletingOrg(false)
                toast.dismiss(id)
                toast.error(error.message)
            },
            onSuccess: async () => {
                setOpen(false)
                toast.dismiss(id)
                const activationId = toast.loading("Activating another organization....")
                let activated = false
                await setActiveOrganization({
                    organizationId: newActiveOrg.id
                }, {
                    onError: (error: any) => {
                        toast.dismiss(activationId)
                        toast.error(error.message)
                    },
                    onSuccess: () => {
                        toast.dismiss(activationId)
                        activated = true
                    }
                })
                setDeletingOrg(false)

                if (activated) {
                    toast.success("Organization deleted", {
                        description: "You've been switched to your other workspace.",
                        duration: 6000,
                    })
                } else {
                    toast.success("Organization deleted", {
                        description: "Couldn't switch workspaces automatically — please pick one.",
                        duration: 6000,
                    })
                }
            }
        })
    }

    if (isOrgSwitching) {
        return (
            <SettingSkeleton />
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
                            "px-4 py-2 styled-shape rounded-lg text-sm font-semibold transition-all capitalize bg-muted cursor-pointer",
                            tab === t ? "bg-card hover:bg-card text-foreground shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        )}
                    >
                        {t}
                    </Button>
                ))}
            </div>

            {tab === "general" && (
                <div className="space-y-4">
                    <div className="bg-card shadow-md styled-shape rounded-lg p-6">
                        <h3 className="text-sm font-bold text-foreground mb-1">Organization Details</h3>
                        <p className="text-xs text-muted-foreground mb-4">Change organization name.</p>
                        {isPending ? (
                            <Skeleton className="w-full h-12 styled-shape rounded-lg" />
                        ) : (
                            <GeneralSettingForm
                                defaultValues={{name: activeOrganization?.name ?? ""}}
                            />
                        )}
                    </div>

                    {role === "owner" && (
                        <div className="bg-card border border-red-500/15 styled-shape rounded-lg p-6">
                            <h3 className="text-sm font-bold text-foreground mb-1">Danger Zone</h3>
                            <p className="text-xs text-muted-foreground mb-4">Permanently delete this organization and all its data.</p>
                            <AlertDialog
                                open={open}
                                onOpenChange={setOpen}
                            >
                                <AlertDialogTrigger
                                    render={
                                        <Button disabled={isPending || !isOnline} className="styled-shape rounded-lg w-full py-5 bg-card border border-red-500/30 shadow-lg text-red-500 hover:bg-red-500/8 font-bold text-sm transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-95 active:translate-y-0.5 active:shadow-sm">
                                            Delete Organization
                                        </Button>
                                    }
                                />
                                <AlertDialogContent className="styled-shape rounded-lg">
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>Delete Organization</AlertDialogTitle>
                                        <AlertDialogDescription>Are you sure you want to delete this organization? This action cannot be undone</AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel
                                            disabled={deletingOrg}
                                            className="cursor-pointer styled-shape rounded-lg"
                                        >
                                            Cancel
                                        </AlertDialogCancel>
                                        <Button
                                            disabled={deletingOrg}
                                            onClick={() => handleDeleteOrg(orgId)}
                                            className="bg-destructive text-white hover:bg-destructive/90 cursor-pointer styled-shape rounded-lg"
                                        >
                                            {deletingOrg ? <Spinner className="w-5 h-5"/> : "Delete Organization"}
                                        </Button>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                            {!isOnline && (
                                <p className="text-xs text-yellow-600 font-medium mt-3">
                                    You must be online to perform this action
                                </p>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/*{tab === "billing" && (*/}
            {/*    <div className="bg-card shadow-md styled-shape rounded-lg p-6">*/}
            {/*        <div className="flex items-center justify-between mb-4">*/}
            {/*            <div>*/}
            {/*                <p className="text-base font-bold text-foreground">{org.plan} Plan</p>*/}
            {/*                <p className="text-xs text-muted-foreground mt-0.5">$299/month · Renews Jun 1, 2026</p>*/}
            {/*            </div>*/}
            {/*            <Badge className="bg-[#C4A84C]/15 text-[#8B7235]">Active</Badge>*/}
            {/*        </div>*/}
            {/*        <div className="grid grid-cols-2 gap-2.5 mb-5">*/}
            {/*            {["Unlimited users", "All features included", "Priority support", "Custom domain", "Advanced analytics", "API access"].map((f) => (*/}
            {/*                <div key={f} className="flex items-center gap-2 text-xs text-foreground">*/}
            {/*                    <CheckCircle size={12} className="text-emerald-500 shrink-0" />*/}
            {/*                    {f}*/}
            {/*                </div>*/}
            {/*            ))}*/}
            {/*        </div>*/}
            {/*        <button className="text-sm text-[#C4A84C] hover:text-[#8B7235] font-semibold transition-colors">Manage billing →</button>*/}
            {/*    </div>*/}
            {/*)}*/}

            {/*{tab === "integrations" && (*/}
            {/*    <div className="space-y-3">*/}
            {/*        {[*/}
            {/*            { name: "QuickBooks", desc: "Sync financial data and invoices", connected: true, logo: "QB" },*/}
            {/*            { name: "Stripe", desc: "Process payments and subscriptions", connected: true, logo: "St" },*/}
            {/*            { name: "Google Calendar", desc: "Sync bookings and staffSchema schedules", connected: false, logo: "GC" },*/}
            {/*            { name: "Slack", desc: "Receive alerts in your workspace", connected: false, logo: "Sl" },*/}
            {/*        ].map((integration) => (*/}
            {/*            <div key={integration.name} className="bg-card shadow-md styled-shape rounded-lg p-4 flex items-center gap-3">*/}
            {/*                <div className="w-10 h-10 bg-muted styled-shape rounded-lg flex items-center justify-center text-xs font-bold text-foreground flex-shrink-0">*/}
            {/*                    {integration.logo}*/}
            {/*                </div>*/}
            {/*                <div className="flex-1">*/}
            {/*                    <p className="text-sm font-semibold text-foreground">{integration.name}</p>*/}
            {/*                    <p className="text-xs text-muted-foreground">{integration.desc}</p>*/}
            {/*                </div>*/}
            {/*                <button className={cn(*/}
            {/*                    "px-3.5 py-1.5 styled-shape rounded-lg text-xs font-bold transition-colors shrink-0",*/}
            {/*                    integration.connected*/}
            {/*                        ? "shadow-md text-muted-foreground hover:border-red-500/40 hover:text-red-500"*/}
            {/*                        : "bg-[#C4A84C] text-[#1A1815] hover:bg-[#B89840]"*/}
            {/*                )}>*/}
            {/*                    {integration.connected ? "Disconnect" : "Connect"}*/}
            {/*                </button>*/}
            {/*            </div>*/}
            {/*        ))}*/}
            {/*    </div>*/}
            {/*)}*/}

            {tab === "invoices" && <InvoiceSettingsTab />}

            {tab === "notifications" && (
                <div className="bg-card shadow-md styled-shape rounded-lg p-6 divide-y divide-border">
                    {isLoading ? (
                        NOTIFICATION_SETTINGS.map((s) => (
                            <div key={s.key} className="flex items-center justify-between py-3.5 first:pt-0 last:pb-0">
                                <div className="space-y-2">
                                    <Skeleton className="h-4 w-32" />
                                    <Skeleton className="h-3 w-48" />
                                </div>
                                <Skeleton className="h-5 w-9 rounded-full" />
                            </div>
                        ))
                    ) : (
                        settings.map((setting) => (
                            <SwitchSetting
                                key={setting.key}
                                id={setting.key}
                                title={setting.title}
                                description={setting.description}
                                isSwitched={setting.enabled}
                                onToggle={handleToggle}
                            />
                        ))
                    )}
                </div>
            )}

            {tab === "invitations" && <InvitationTab />}
        </div>
    );
}
export default SettingsWrapper
