'use client'

import {Field, FieldError, FieldGroup, FieldLabel, FieldSet} from "@/components/ui/field";
import {Input} from "@/components/ui/input";
import {Button} from "@/components/ui/button";
import Rule from "@/app/(auth)/_components/rule";
import {Spinner} from "@/components/ui/spinner";
import { Controller, useForm, useWatch } from "react-hook-form";
import {AcceptInviteSchema} from "@/lib/form-schemas";
import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import {useNetwork} from "@/components/providers/network-provider";
import { useState } from "react";
import {getPasswordStrength} from "@/lib/utils";
import {Briefcase, Clock, Eye, EyeOff, Shield, Sparkles } from "lucide-react";
import Link from "next/link";
import z from "zod";
import {useAuth} from "@/lib/context/auth-context";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

type UserCreationFormProps = {
    organizationId: string;
    invitationId: string;
    orgName: string;
    email: string;
    name: string;
    phone: string;
    role: string;
    position: string;
    expiry: {
        expired: boolean
        urgent?: boolean
        label?: string
    };
}

type AcceptInviteValues = z.input<typeof AcceptInviteSchema>;

const UserCreationForm = ({ organizationId, invitationId, orgName, name, email, phone, role, position, expiry }: UserCreationFormProps) => {
    const {isOnline} = useNetwork()
    const {signUp} = useAuth()
    const {push} = useRouter()
    const [showPassword, setShowPassword] = useState(false);
    const { control, formState: { isSubmitting }, setValue, handleSubmit } = useForm<AcceptInviteValues>({
        resolver: zodResolver(AcceptInviteSchema),
        defaultValues: {
            name,
            email,
            phone,
            password: "",
        },
    });

    const password = useWatch({ control, name: "password" })
    const rules = getPasswordStrength(password)
    const rulesMet = rules.length && rules.hasSpecial && rules.hasNumber && rules.hasUpper

    const isEmpty = !!(name && email && phone && password)


    const generatePassword = () => {
        const charset = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*";
        const values = crypto.getRandomValues(new Uint32Array(16));
        const pwd = Array.from(values, (v) => charset[v % charset.length]).join("");
        setValue("password", pwd, { shouldValidate: true, shouldDirty: true });
        setShowPassword(true);
    };

    const onSubmit = async (values: AcceptInviteValues) => {
        await signUp({
            name: values.name,
            email: values.email,
            password: values.password,
        }, {
            onError: (error) => {
                if (error.error.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") {
                    toast.error("You already have an account with this email address. Please sign in to accept.");
                    push(`/sign-in`)
                    return
                }
                toast.error("Failed to create account. Please try again.")
            },
            onSuccess: async () => {
                toast.success("Account created. Please sign in to join your organization.")
                push(`/sign-in?invitationId=${invitationId}&organizationId=${organizationId}`)
            }
        })
    }

    return (
        <div>
            <form
                className="min-h-screen flex bg-background"
                onSubmit={handleSubmit(onSubmit)}
            >
                <div className="flex-1 flex items-center justify-center px-8 py-12">
                    <div className="w-full max-w-xl">
                        <div className="flex items-center justify-start mb-8">
                            <Image
                                src="/logo.png"
                                alt="Archispace Logo"
                                className="object-cover inset-0 w-16 h-16"
                                width={1000}
                                height={1200}
                            />
                        </div>
                        <p className="text-[10px] font-bold text-[#214079] uppercase tracking-widest mb-3">Accept invitation</p>
                        <h1 className="text-3xl font-bold text-foreground mb-1 tracking-tight" style={{ fontFamily: "var(--font-display)" }}>Create your account</h1>
                        <p className="text-muted-foreground text-sm mb-8">You&#39;re about to join {orgName}</p>

                        <div className="flex flex-wrap items-center gap-2 mb-4">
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

                        <div className={`flex items-center gap-1.5 text-xs mb-8 ${expiry.urgent ? "text-amber-600" : "text-muted-foreground"}`}>
                            <Clock className="h-3.5 w-3.5" />
                            <span>{expiry.label}</span>
                        </div>

                        <div className="space-y-4">
                            <FieldGroup>
                                <FieldSet>
                                    <Controller
                                        name="name"
                                        control={control}
                                        render={({ field, fieldState }) => (
                                            <Field data-invalid={fieldState.invalid}>
                                                <FieldLabel
                                                    htmlFor="name"
                                                    className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                >
                                                    Full Name
                                                </FieldLabel>
                                                <Input
                                                    noRing
                                                    {...field}
                                                    type="text"
                                                    id="name"
                                                    className="shadow-md w-full p-5 styled-shape rounded-lg border border-border bg-card text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                    disabled={isSubmitting}
                                                    placeholder="e.g. John Doe"
                                                    aria-label="Full name"
                                                    aria-invalid={fieldState.invalid}
                                                    aria-describedby={
                                                        fieldState.invalid ? "first-name-error" : undefined
                                                    }
                                                />
                                                {fieldState.invalid && (
                                                    <FieldError
                                                        id="first-name-error"
                                                        errors={[fieldState.error]}
                                                        className="form-error"
                                                    />
                                                )}
                                            </Field>
                                        )}
                                    />

                                    <Controller
                                        name="email"
                                        control={control}
                                        render={({ fieldState }) => (
                                            <Field data-invalid={fieldState.invalid}>
                                                <FieldLabel
                                                    htmlFor="email"
                                                    className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                >
                                                    Work Email
                                                </FieldLabel>
                                                <Input
                                                    readOnly
                                                    noRing
                                                    value={email}
                                                    type="email"
                                                    id="email"
                                                    className="shadow-md w-full p-5 styled-shape rounded-lg border border-border bg-card text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all cursor-not-allowed"
                                                    disabled={isSubmitting}
                                                    aria-label="email address"
                                                    aria-invalid={fieldState.invalid}
                                                    aria-readonly={true}
                                                    aria-describedby={
                                                        fieldState.invalid ? "email-error" : undefined
                                                    }
                                                />
                                                {fieldState.invalid && (
                                                    <FieldError
                                                        id="email-error"
                                                        errors={[fieldState.error]}
                                                    />
                                                )}
                                            </Field>
                                        )}
                                    />

                                    <Controller
                                        name="phone"
                                        control={control}
                                        render={({ field, fieldState }) => (
                                            <Field data-invalid={fieldState.invalid}>
                                                <FieldLabel
                                                    htmlFor="phone"
                                                    className="text-xs font-semibold text-foreground uppercase tracking-wider"
                                                >
                                                    Phone
                                                </FieldLabel>
                                                <div className="relative">
                                                    <Input
                                                        noRing
                                                        {...field}
                                                        type="text"
                                                        id="phone"
                                                        className="shadow-md w-full p-5 styled-shape rounded-lg border border-border bg-card text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                        disabled={isSubmitting}
                                                        aria-label="phone number"
                                                        aria-invalid={fieldState.invalid}
                                                        aria-describedby={
                                                            fieldState.invalid
                                                                ? "phone-error"
                                                                : undefined
                                                        }
                                                    />
                                                </div>
                                                {fieldState.invalid && (
                                                    <FieldError
                                                        id="phone-error"
                                                        errors={[fieldState.error]}
                                                    />
                                                )}
                                            </Field>
                                        )}
                                    />
                                    <Controller
                                        name="password"
                                        control={control}
                                        render={({field, fieldState}) => (
                                            <Field data-invalid={fieldState.invalid}>
                                                <FieldLabel
                                                    htmlFor="password-sign-up"
                                                    className="text-xs font-semibold text-foreground uppercase tracking-wider"
                                                >
                                                    Password
                                                </FieldLabel>
                                                <div className="flex gap-2 items-center justify-between">
                                                    <div className="relative flex-1">
                                                        <Input
                                                            noRing
                                                            {...field}
                                                            type={showPassword ? "text" : "password"}
                                                            id="password-sign-up"
                                                            className="shadow-md w-full p-5 styled-shape rounded-lg border border-border bg-card text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#214079]/40 focus:border-[#214079] transition-all"
                                                            placeholder="••••••••"
                                                            autoComplete="current-password webauthn"
                                                            disabled={isSubmitting}
                                                            aria-label="password"
                                                            aria-invalid={fieldState.invalid}
                                                            aria-describedby={
                                                                fieldState.invalid
                                                                    ? "password-sign-up-error"
                                                                    : undefined
                                                            }
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={() => setShowPassword((v) => !v)}
                                                            className="absolute inset-y-0 z-1 right-3 flex items-center text-muted-foreground hover:text-primary cursor-pointer"
                                                            aria-label={showPassword ? "Hide password" : "Show password"}
                                                            title={showPassword ? "Hide password" : "Show password"}
                                                        >
                                                            {showPassword ? (
                                                                <EyeOff className="h-4 w-4"/>
                                                            ) : (
                                                                <Eye className="h-4 w-4"/>
                                                            )}
                                                        </button>
                                                    </div>

                                                    <Button
                                                        title="Generate password"
                                                        type="button"
                                                        variant="outline"
                                                        onClick={generatePassword}
                                                        disabled={isSubmitting}
                                                        className="styled-shape rounded-lg shadow-md py-5 px-3 text-xs text-[#214079] hover:text-[#3D5A8B] font-medium cursor-pointer disabled:opacity-50 active:scale-95 active:translate-y-0.5 active:shadow-sm"
                                                    >
                                                        <Sparkles className="h-4 w-4"/>
                                                    </Button>
                                                </div>
                                                {fieldState.invalid && (
                                                    <FieldError
                                                        id="password-sign-up-error"
                                                        errors={[fieldState.error]}
                                                    />
                                                )}
                                                {password.length > 0 && (
                                                    <div className="flex gap-2">
                                                        <div className="flex flex-col gap-2">
                                                            <Rule met={rules?.length} label="At least 8 characters" />
                                                            <Rule met={rules?.hasUpper} label="One uppercase letter" />
                                                        </div>
                                                        <div className="flex flex-col gap-2">
                                                            <Rule met={rules?.hasNumber} label="One number" />
                                                            <Rule met={rules?.hasSpecial} label="One special character" />
                                                        </div>
                                                    </div>
                                                )}
                                            </Field>
                                        )}
                                    />
                                </FieldSet>
                            </FieldGroup>
                            <Field className="flex flex-col items-end gap-3 pt-4">
                                <Button
                                    type="submit"
                                    disabled={isSubmitting || !isEmpty || !rulesMet || !isOnline}
                                    data-disabled={isSubmitting || !isEmpty || !rulesMet || !isOnline}
                                    className="flex gap-2 items-center justify-center w-full py-5 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] font-bold styled-shape rounded-lg text-sm transition-colors shadow-md shadow-[#214079]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-95 active:translate-y-0.5 active:shadow-sm"
                                >
                                    {isSubmitting ? (
                                        <Spinner className="h-5 w-5"/>
                                    ) : "Accept and create account"}
                                </Button>
                                {!isOnline && (
                                    <p className="text-xs text-yellow-600 font-medium">
                                        You must be online to perform this action
                                    </p>
                                )}
                            </Field>
                        </div>
                        <p className="mt-7 text-center text-sm text-muted-foreground">
                            Already have an account?{" "}
                            <Link href="/sign-in" className="text-[#214079] hover:text-[#3D5A8B] font-semibold transition-colors">Sign in</Link>
                        </p>
                    </div>
                </div>
            </form>
        </div>
    )
}
export default UserCreationForm
