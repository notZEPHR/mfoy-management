'use client'

import {useState} from 'react'
import {cn} from "@/lib/utils";
import SwitchSetting from "@/components/switch-setting";
import {NOTIFICATION_SETTINGS} from "@/constants/utils";
import {Input} from "@/components/ui/input";
import {Button} from "@/components/ui/button";
import {GeneralSettingsSchema} from "@/lib/form-schemas";
import z from "zod";
import {Controller, useForm, useWatch} from "react-hook-form";
import {zodResolver} from "@hookform/resolvers/zod";
import {Field, FieldError, FieldGroup, FieldSet} from "@/components/ui/field";
import {Spinner} from "@/components/ui/spinner";

type Values = z.input<typeof GeneralSettingsSchema>

const SettingsWrapper = () => {
    const [tab, setTab] = useState("general");
    const [settings, setSettings] = useState(NOTIFICATION_SETTINGS);
    const tabs = ["general", "notifications"];
    // const tabs = ["general", "billing", "integrations", "notifications"];

    const { control, formState: {isSubmitting}, handleSubmit } = useForm<Values>({
        resolver: zodResolver(GeneralSettingsSchema),
        defaultValues: { name: "" }
    })

    const isValid = useWatch({ control, name: "name" })

    const onSubmit = (values: Values) => {
        // values.id will be present when mode === "edit"
        console.log(values)
    }

    const handleToggle = (id: string, value: boolean) => {
        setSettings(prev =>
            prev.map(s => s.id === id ? { ...s, isSwitched: value } : s)
        );
    };

    return (
        <div className="max-w-2xl">
            <div className="flex gap-1 bg-muted rounded-xl p-1 mb-6 w-fit">
                {tabs.map((t) => (
                    <Button
                        key={t}
                        onClick={() => setTab(t)}
                        className={cn(
                            "px-4 py-2 rounded-lg text-sm font-semibold transition-all capitalize bg-muted cursor-pointer",
                            tab === t ? "bg-card hover:bg-card text-foreground shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        )}
                    >
                        {t}
                    </Button>
                ))}
            </div>

            {tab === "general" && (
                <div className="space-y-4">
                    <form onSubmit={handleSubmit(onSubmit)}>
                        <div className="bg-card border border-border rounded-xl p-6">
                            <h3 className="text-sm font-bold text-foreground mb-1">Organization Details</h3>
                            <p className="text-xs text-muted-foreground mb-4">Change organization name.</p>
                            <div className="space-y-4">
                                <FieldGroup>
                                    <FieldSet>
                                        <Controller
                                            name="name"
                                            control={control}
                                            render={({ field, fieldState }) => (
                                                <Field data-invalid={fieldState.invalid}>
                                                    {/*<FieldLabel*/}
                                                    {/*    htmlFor="name"*/}
                                                    {/*    className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"*/}
                                                    {/*>*/}
                                                    {/*    Organization Name*/}
                                                    {/*</FieldLabel>*/}
                                                    <Input
                                                        noRing
                                                        {...field}
                                                        type="text"
                                                        id="name"
                                                        className="w-full p-5 rounded-xl border border-border bg-card text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                                        placeholder="Hilton Lodge"
                                                        disabled={isSubmitting}
                                                        aria-label="supplier name"
                                                        aria-invalid={fieldState.invalid}
                                                        aria-describedby={fieldState.invalid ? "name-error" : undefined}
                                                    />
                                                    {fieldState.invalid && (
                                                        <FieldError id="name-error" errors={[fieldState.error]} />
                                                    )}
                                                </Field>
                                            )}
                                        />
                                    </FieldSet>
                                </FieldGroup>
                                <Field>
                                    <Button
                                        type="submit"
                                        disabled={isSubmitting || !isValid}
                                        className="w-full py-3 bg-[#C4A84C] hover:bg-[#B89840] text-[#1A1815] font-bold text-sm transition-colors shadow-md shadow-[#C4A84C]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none"
                                    >
                                        {isSubmitting ? <Spinner className="h-5 w-5"/> : "Save changes"}
                                    </Button>
                                </Field>
                            </div>
                        </div>
                    </form>
                    <div className="bg-card border border-red-500/15 rounded-xl p-6">
                        <h3 className="text-sm font-bold text-foreground mb-1">Danger Zone</h3>
                        <p className="text-xs text-muted-foreground mb-4">Permanently delete this organization and all its data.</p>
                        <Button
                            type="submit"
                            className="w-full py-3 bg-card border border-red-500/30 text-red-500 hover:bg-red-500/8 font-bold text-sm transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none"
                        >
                            {isSubmitting ? <Spinner className="h-5 w-5"/> : "Delete Organization"}
                        </Button>
                    </div>
                </div>
            )}

            {/*{tab === "billing" && (*/}
            {/*    <div className="bg-card border border-border rounded-xl p-6">*/}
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
            {/*            { name: "Google Calendar", desc: "Sync bookings and staff schedules", connected: false, logo: "GC" },*/}
            {/*            { name: "Slack", desc: "Receive alerts in your workspace", connected: false, logo: "Sl" },*/}
            {/*        ].map((integration) => (*/}
            {/*            <div key={integration.name} className="bg-card border border-border rounded-xl p-4 flex items-center gap-3">*/}
            {/*                <div className="w-10 h-10 bg-muted rounded-xl flex items-center justify-center text-xs font-bold text-foreground flex-shrink-0">*/}
            {/*                    {integration.logo}*/}
            {/*                </div>*/}
            {/*                <div className="flex-1">*/}
            {/*                    <p className="text-sm font-semibold text-foreground">{integration.name}</p>*/}
            {/*                    <p className="text-xs text-muted-foreground">{integration.desc}</p>*/}
            {/*                </div>*/}
            {/*                <button className={cn(*/}
            {/*                    "px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors shrink-0",*/}
            {/*                    integration.connected*/}
            {/*                        ? "border border-border text-muted-foreground hover:border-red-500/40 hover:text-red-500"*/}
            {/*                        : "bg-[#C4A84C] text-[#1A1815] hover:bg-[#B89840]"*/}
            {/*                )}>*/}
            {/*                    {integration.connected ? "Disconnect" : "Connect"}*/}
            {/*                </button>*/}
            {/*            </div>*/}
            {/*        ))}*/}
            {/*    </div>*/}
            {/*)}*/}

            {tab === "notifications" && (
                <div className="bg-card border border-border rounded-xl p-6 divide-y divide-border">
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
