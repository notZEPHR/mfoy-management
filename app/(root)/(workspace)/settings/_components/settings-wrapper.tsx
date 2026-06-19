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



const SettingsWrapper = () => {
    const [tab, setTab] = useState("general");
    const [settings, setSettings] = useState(NOTIFICATION_SETTINGS);
    const tabs = ["general", "notifications"];
    const {isOrgSwitching, activeOrganization} = useOrg()
    const {isPending} = useAuth()
    const {isOnline} = useNetwork()
    // const tabs = ["general", "billing", "integrations", "notifications"];

    const handleToggle = (id: string, value: boolean) => {
        setSettings(prev =>
            prev.map(s => s.id === id ? { ...s, isSwitched: value } : s)
        );
    };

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
                                defaultValues={
                                    {
                                        id: activeOrganization?.id,
                                        name: activeOrganization?.name ?? ""
                                    }
                                }
                            />
                        )}
                    </div>

                    <div className="bg-card border border-red-500/15 styled-shape rounded-lg p-6">
                        <h3 className="text-sm font-bold text-foreground mb-1">Danger Zone</h3>
                        <p className="text-xs text-muted-foreground mb-4">Permanently delete this organization and all its data.</p>
                        <AlertDialog>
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
                                        className="cursor-pointer styled-shape rounded-lg"
                                    >
                                        Cancel
                                    </AlertDialogCancel>
                                    <Button
                                        className="bg-destructive text-white hover:bg-destructive/90 cursor-pointer styled-shape rounded-lg"
                                    >
                                        Delete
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

            {tab === "notifications" && (
                <div className="bg-card shadow-md styled-shape rounded-lg p-6 divide-y divide-border">
                    {settings.map((setting) => (
                        <SwitchSetting
                            key={setting.id}
                            id={setting.id}
                            title={setting.title}
                            description={setting.description}
                            isSwitched={setting.isSwitched}
                            onToggle={handleToggle}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
export default SettingsWrapper
