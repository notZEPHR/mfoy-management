'use client'

import { useState } from 'react'
import {Eye, EyeOff, Layers} from "lucide-react";
import Image from "next/image";
import { Button } from "@base-ui/react/button";
import { Input } from "@/components/ui/input";
import {SignUpSchema, SignInSchema } from "@/lib/form-schemas";
import {Controller, useForm, useWatch} from "react-hook-form";
import {zodResolver} from "@hookform/resolvers/zod";
import {getPasswordStrength} from "@/lib/utils";
import {Field, FieldError, FieldGroup, FieldLabel, FieldSet} from "@/components/ui/field";
import Link from "next/link";
import z from "zod";
import Rule from "@/app/(auth)/_components/rule";
import { Spinner } from "@/components/ui/spinner";
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select";
import {toast} from "sonner";
import {useAuth} from "@/lib/context/auth-context";
import EmailResend from "@/app/(auth)/_components/email-resend";
import {ORGANIZATION_TYPE} from "@/constants/utils";

interface AuthFormProps {
    type: "sign-in" | "sign-up"
}

type SignUpValues = z.input<typeof SignUpSchema>;
type SignInValues = z.input<typeof SignInSchema>;

const AuthForm = ({ type }: AuthFormProps) => {
    const [showPassword, setShowPassword] = useState(false);
    const [isSocialSignIn, setIsSocialSignIn] = useState(false)
    const [sent, setSent] = useState(false)
    const {signIn, signUp} = useAuth()

    const signUpForm = useForm<SignUpValues>({
        resolver: zodResolver(SignUpSchema),
        defaultValues: {
            firstName: "",
            lastName: "",
            email: "",
            organizationName: "",
            organizationType: "",
            phone: "",
            password: "",
        },
    });


    const password = useWatch({ control: signUpForm.control, name: "password", disabled: type === 'sign-in' })
    const rules = getPasswordStrength(password)
    const rulesMet = rules.length && rules.hasSpecial && rules.hasNumber && rules.hasUpper

    const signInForm = useForm<SignInValues>({
        resolver: zodResolver(SignInSchema),
        defaultValues: {
            email: "",
            password: "",
        },
    });

    const {isSubmitting: isSigningUp} = signUpForm.formState;
    const {isSubmitting: isSigningIn} = signInForm.formState;
    const {getValues} = signUpForm;
    const isValid = type === 'sign-in' ? signInForm.formState.isValid : signUpForm.formState.isValid

    const onSignUp = async (values: SignUpValues) => {
        await signUp({
            name: `${values.firstName} ${values.lastName}`,
            email: values.email,
            password: values.password,
            phone: values.phone,
            callbackURL: `/onboarding?name=${encodeURIComponent(values.organizationName)}&type=${encodeURIComponent(values.organizationType)}`
        }, {
            onError: (error) => {
                if (error.error.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") {
                    toast.error("Failed to Sign Up. Please try again.");
                } else {
                    toast.error("An unexpected error occurred. Please try again.");
                }
            },
            onSuccess: async () => {
                setSent(true)
                toast.success("Signed up successfully.");
            }
        })
    }

    const onSignIn = async (values: SignInValues) => {
        await signIn({
            email: values.email,
            password: values.password,
            callbackURL: "/"
        }, {
            onError: (error) => {
                toast.error(error.error.message || "Failed to sign in")
            },
            onSuccess: () => {
                toast.success("Sign in successfully")
            }
        })
    }

    const onSocialSignIn = async () => {
        setIsSocialSignIn(true)
        try {
            toast.success("Success")
        } catch (error) {
            toast.error("Failed to sign in")
        } finally {
            setIsSocialSignIn(false)
        }
    }

    return (
        <>
            {type === "sign-in" && (
                <form
                    className="min-h-screen flex bg-background"
                    onSubmit={signInForm.handleSubmit(onSignIn)}
                >
                    <div className="hidden lg:flex lg:w-[55%] relative overflow-hidden">
                        <Image
                            src="/images/auth-image.jpg"
                            alt="Luxury lodge interior"
                            className="absolute object-cover inset-0 w-full h-full"
                            width={1000}
                            height={1200}
                        />
                        <div className="absolute inset-0 bg-linear-to-br from-[#1A1815]/92 via-[#1A1815]/75 to-[#C4A84C]/25" />
                        <div className="relative flex flex-col justify-between p-14 w-full">
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-[#C4A84C] flex items-center justify-center shadow-lg">
                                    <Layers size={17} className="text-[#1A1815]" />
                                </div>
                                <span className="text-white font-semibold text-lg tracking-tight">Nexus Suite</span>
                            </div>
                            <div>
                                <p className="text-[#C4A84C] text-xs font-bold uppercase tracking-widest mb-4">Trusted by 340+ businesses</p>
                                <blockquote className="text-white/90 text-xl font-light leading-relaxed mb-6" style={{ fontFamily: "var(--font-display)" }}>
                                    &#34;The only platform that truly understands both the precision of supply chain and the warmth of hospitality.&#34;
                                </blockquote>
                                <div className="flex items-center gap-3">
                                    <Image
                                        src="/images/aisha-mwenda.png"
                                        alt="Aisha Mwenda"
                                        className="w-10 h-10 object-cover rounded-full border-2 border-white/20 bg-muted"
                                        width={48}
                                        height={48}
                                    />
                                    <div>
                                        <p className="text-white text-sm font-semibold">Sarah Mitchell</p>
                                        <p className="text-white/50 text-xs">General Manager, Verdant Lodge & Spa</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex-1 flex items-center justify-center px-8 py-12">
                        <div className="w-full max-w-90">
                            <div className="lg:hidden flex items-center gap-2.5 mb-10">
                                <div className="w-8 h-8 rounded-xl bg-[#C4A84C] flex items-center justify-center">
                                    <Layers size={15} className="text-[#1A1815]" />
                                </div>
                                <span className="font-semibold text-foreground tracking-tight">Nexus Suite</span>
                            </div>
                            <p className="text-[10px] font-bold text-[#C4A84C] uppercase tracking-widest mb-3">Welcome back</p>
                            <h1 className="text-3xl font-bold text-foreground mb-1 tracking-tight" style={{ fontFamily: "var(--font-display)" }}>Sign in</h1>
                            <p className="text-muted-foreground text-sm mb-8">Access your organization workspace</p>
                            <div className="space-y-4">
                                <FieldGroup>
                                    <FieldSet>
                                        <Controller
                                            name="email"
                                            control={signInForm.control}
                                            render={({ field, fieldState }) => (
                                                <Field data-invalid={fieldState.invalid}>
                                                    <FieldLabel
                                                        htmlFor="email-sign-in"
                                                        className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                    >
                                                        Email
                                                    </FieldLabel>
                                                    <Input
                                                        {...field}
                                                        type="email"
                                                        id="email-sign-in"
                                                        className="w-full p-5 rounded-xl border border-border bg-card text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                                        placeholder="johndoe@gmail.com"
                                                        autoComplete="email webauthn"
                                                        disabled={isSigningIn || isSocialSignIn}
                                                        aria-label="email address"
                                                        aria-invalid={fieldState.invalid}
                                                        aria-describedby={
                                                            fieldState.invalid ? "email-sign-in-error" : undefined
                                                        }
                                                    />
                                                    {fieldState.invalid && (
                                                        <FieldError
                                                            id="email-sign-in-error"
                                                            errors={[fieldState.error]}
                                                        />
                                                    )}
                                                </Field>
                                            )}
                                        />
                                        <Controller
                                            name="password"
                                            control={signInForm.control}
                                            render={({field, fieldState}) => (
                                                <Field data-invalid={fieldState.invalid}>
                                                    <FieldLabel
                                                        htmlFor="password-sign-in"
                                                        className="text-xs font-semibold text-foreground uppercase tracking-wider"
                                                    >
                                                        Password
                                                    </FieldLabel>
                                                    <div className="relative">
                                                        <Input
                                                            {...field}
                                                            type={showPassword ? "text" : "password"}
                                                            id="password-sign-in"
                                                            className="w-full p-5 rounded-xl border border-border bg-card text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                                            placeholder="••••••••"
                                                            autoComplete="current-password webauthn"
                                                            disabled={isSigningIn || isSocialSignIn}
                                                            aria-label="password"
                                                            aria-invalid={fieldState.invalid}
                                                            aria-describedby={
                                                                fieldState.invalid
                                                                    ? "password-sign-in-error"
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
                                                    {fieldState.invalid && (
                                                        <FieldError
                                                            id="password-sign-in-error"
                                                            errors={[fieldState.error]}
                                                        />
                                                    )}
                                                </Field>
                                            )}
                                        />
                                    </FieldSet>
                                </FieldGroup>
                                <Field className="flex items-center justify-end text-end">
                                    <Link href={`${isSigningIn || isSocialSignIn ? "#" : "/forgot-password"}`} className="text-xs text-[#C4A84C] hover:text-[#8B7235] transition-colors font-medium cursor-pointer">Forgot password?</Link>
                                </Field>
                                <Field>
                                    <Button
                                        type="submit"
                                        disabled={isSigningIn || isSocialSignIn || !isValid}
                                        className="flex gap-2 items-center justify-center w-full py-3 bg-[#C4A84C] hover:bg-[#B89840] text-[#1A1815] font-bold rounded-xl text-sm transition-colors shadow-md shadow-[#C4A84C]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none"
                                    >
                                        {isSigningIn ? (
                                            <Spinner className="h-5 w-5"/>
                                        ) : "Sign in to workspace"}
                                    </Button>
                                </Field>
                            </div>
                            <div className="mt-5 flex items-center gap-3">
                                <div className="flex-1 h-px bg-border" />
                                <span className="text-xs text-muted-foreground">or</span>
                                <div className="flex-1 h-px bg-border" />
                            </div>
                            <Field>
                                <Button
                                    onClick={onSocialSignIn}
                                    disabled={isSigningIn || isSocialSignIn}
                                    className="mt-4 w-full py-3 border border-border rounded-xl text-sm text-foreground hover:bg-muted/50 transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
                                >
                                    {isSocialSignIn ? (
                                        <Spinner className="h-5 w-5"/>
                                    ) : (
                                        <>
                                            <Image src="/google-light.svg" alt="google-light-logo" width={20} height={20} className="dark:hidden"/>
                                            <Image src="/google-dark.svg" alt="google-dark-logo" width={20} height={20} className="hidden dark:block"/>
                                            Continue with Google
                                        </>
                                    )}
                                </Button>
                            </Field>
                            <Field>
                                <p className="mt-7 text-center text-sm text-muted-foreground">
                                    No account?{" "}
                                    <Link href={`${isSigningIn || isSocialSignIn ? "#" : "/sign-up"}`} className="text-[#C4A84C] hover:text-[#8B7235] font-semibold transition-colors cursor-pointer">
                                        Create one free
                                    </Link>
                                </p>
                            </Field>
                        </div>
                    </div>
                </form>
            )}
            {type === "sign-up" && (
                sent ? (
                    <EmailResend
                        type="sign-up"
                        text="We&#39;ve sent a verification link to your email address. Please verify your account to continue."
                        email={getValues("email")}
                        organizationName={getValues("organizationName")}
                        organizationType={getValues("organizationType")}
                    />
                ) : (
                    <form
                        className="min-h-screen flex bg-background"
                        onSubmit={signUpForm.handleSubmit(onSignUp)}
                    >
                        <div className="hidden lg:flex lg:w-[55%] relative overflow-hidden">
                            <Image
                                src="/images/auth-image-2.jpg"
                                alt="Hardware store"
                                className="absolute inset-0 w-full h-full object-cover"
                                width={1000}
                                height={1200}
                            />
                            <div className="absolute inset-0 bg-linear-to-br from-[#1A1815]/92 via-[#1A1815]/72 to-[#5C7A58]/35" />
                            <div className="relative flex flex-col justify-between p-14 w-full">
                                <div className="flex items-center gap-3">
                                    <div className="w-9 h-9 rounded-xl bg-[#C4A84C] flex items-center justify-center">
                                        <Layers size={17} className="text-[#1A1815]" />
                                    </div>
                                    <span className="text-white font-semibold text-lg tracking-tight">Nexus Suite</span>
                                </div>
                                <div>
                                    <h2 className="text-white text-4xl font-light leading-snug mb-4" style={{ fontFamily: "var(--font-display)" }}>
                                        Built for businesses<br />that demand excellence.
                                    </h2>
                                    <p className="text-white/50 text-sm">Hardware. Hospitality. One intelligent platform.</p>
                                </div>
                            </div>
                        </div>
                        <div className="flex-1 flex items-center justify-center px-8 py-12">
                            <div className="w-full max-w-90">
                                <p className="text-[10px] font-bold text-[#C4A84C] uppercase tracking-widest mb-3">Get started free</p>
                                <h1 className="text-3xl font-bold text-foreground mb-1 tracking-tight" style={{ fontFamily: "var(--font-display)" }}>Create account</h1>
                                <p className="text-muted-foreground text-sm mb-8">14-day trial, no credit card required</p>
                                <div className="space-y-4">
                                    <FieldGroup>
                                        <FieldSet>
                                            <div className="grid grid-cols-2 gap-3">
                                                <Controller
                                                    name="firstName"
                                                    control={signUpForm.control}
                                                    render={({field, fieldState}) => (
                                                        <Field data-invalid={fieldState.invalid}>
                                                            <FieldLabel
                                                                htmlFor="firstName"
                                                                className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                            >
                                                                First Name
                                                            </FieldLabel>
                                                            <Input
                                                                {...field}
                                                                type="text"
                                                                id="firstName"
                                                                className="w-full p-5 rounded-xl border border-border bg-card text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                                                placeholder="John"
                                                                disabled={isSigningUp}
                                                                aria-label="First name"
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
                                                    name="lastName"
                                                    control={signUpForm.control}
                                                    render={({field, fieldState}) => (
                                                        <Field data-invalid={fieldState.invalid}>
                                                            <FieldLabel
                                                                htmlFor="lastName"
                                                                className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                            >
                                                                Last Name
                                                            </FieldLabel>
                                                            <Input
                                                                {...field}
                                                                type="text"
                                                                id="lastName"
                                                                className="w-full p-5 rounded-xl border border-border bg-card text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                                                placeholder="Doe"
                                                                disabled={isSigningUp}
                                                                aria-label="Last name"
                                                                aria-invalid={fieldState.invalid}
                                                                aria-describedby={
                                                                    fieldState.invalid ? "last-name-error" : undefined
                                                                }
                                                            />
                                                            {fieldState.invalid && (
                                                                <FieldError
                                                                    id="last-name-error"
                                                                    errors={[fieldState.error]}
                                                                />
                                                            )}
                                                        </Field>
                                                    )}
                                                />
                                            </div>

                                            <Controller
                                                name="email"
                                                control={signUpForm.control}
                                                render={({ field, fieldState }) => (
                                                    <Field data-invalid={fieldState.invalid}>
                                                        <FieldLabel
                                                            htmlFor="email-sign-up"
                                                            className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                        >
                                                            Work Email
                                                        </FieldLabel>
                                                        <Input
                                                            {...field}
                                                            type="email"
                                                            id="email-sign-up"
                                                            className="w-full p-5 rounded-xl border border-border bg-card text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                                            placeholder="johndoe@gmail.com"
                                                            autoComplete="email webauthn"
                                                            disabled={isSigningUp}
                                                            aria-label="email address"
                                                            aria-invalid={fieldState.invalid}
                                                            aria-describedby={
                                                                fieldState.invalid ? "email-sign-up-error" : undefined
                                                            }
                                                        />
                                                        {fieldState.invalid && (
                                                            <FieldError
                                                                id="email-sign-up-error"
                                                                errors={[fieldState.error]}
                                                            />
                                                        )}
                                                    </Field>
                                                )}
                                            />
                                            <div className="grid grid-cols-2 gap-3">
                                                <Controller
                                                    name="organizationName"
                                                    control={signUpForm.control}
                                                    render={({field, fieldState}) => (
                                                        <Field data-invalid={fieldState.invalid}>
                                                            <FieldLabel
                                                                htmlFor="organizationName"
                                                                className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                            >
                                                                Organization Name
                                                            </FieldLabel>
                                                            <Input
                                                                {...field}
                                                                type="text"
                                                                id="organizationName"
                                                                className="w-full p-5 rounded-xl border border-border bg-card text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                                                placeholder="Hilton Lodge"
                                                                disabled={isSigningUp}
                                                                aria-label="Organization name"
                                                                aria-invalid={fieldState.invalid}
                                                                aria-describedby={
                                                                    fieldState.invalid ? "organization-name-error" : undefined
                                                                }
                                                            />
                                                            {fieldState.invalid && (
                                                                <FieldError
                                                                    id="organization-name-error"
                                                                    errors={[fieldState.error]}
                                                                    className="form-error"
                                                                />
                                                            )}
                                                        </Field>
                                                    )}
                                                />
                                                <Controller
                                                    name="organizationType"
                                                    control={signUpForm.control}
                                                    render={({field, fieldState}) => (
                                                        <Field data-invalid={fieldState.invalid}>
                                                            <FieldLabel
                                                                htmlFor="organizationType"
                                                                className="text-xs font-semibold text-foreground mb-1.5 block uppercase tracking-wider"
                                                            >
                                                                Type
                                                            </FieldLabel>
                                                            <Select
                                                                items={ORGANIZATION_TYPE}
                                                                name="organizationType"
                                                                value={field.value}
                                                                onValueChange={(value) => {
                                                                    field.onChange(value);
                                                                }}
                                                                disabled={isSigningUp}
                                                            >
                                                                <SelectTrigger
                                                                    id="organization-type-trigger"
                                                                    aria-invalid={fieldState.invalid}
                                                                    className="w-full p-5 rounded-xl border border-border bg-card text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                                                >
                                                                    <SelectValue placeholder="Select type"/>
                                                                </SelectTrigger>
                                                                <SelectContent className="p-2 w-full" alignItemWithTrigger={false}>
                                                                    {ORGANIZATION_TYPE.map((type) => (
                                                                        <SelectItem key={type.value} className="cursor-pointer" value={type.value}>{type.label}</SelectItem>
                                                                    ))}
                                                                </SelectContent>
                                                            </Select>
                                                            {fieldState.invalid && (
                                                                <FieldError
                                                                    id="organization-type-error"
                                                                    errors={[fieldState.error]}
                                                                />
                                                            )}
                                                        </Field>
                                                    )}
                                                />
                                            </div>
                                            <Controller
                                                name="phone"
                                                control={signUpForm.control}
                                                render={({field, fieldState}) => (
                                                    <Field data-invalid={fieldState.invalid}>
                                                        <FieldLabel
                                                            htmlFor="phone"
                                                            className="text-xs font-semibold text-foreground uppercase tracking-wider"
                                                        >
                                                            Phone
                                                        </FieldLabel>
                                                        <div className="relative">
                                                            <Input
                                                                {...field}
                                                                type="text"
                                                                id="phone"
                                                                className="w-full p-5 rounded-xl border border-border bg-card text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                                                placeholder="0712345678"
                                                                disabled={isSigningUp}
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
                                                control={signUpForm.control}
                                                render={({field, fieldState}) => (
                                                    <Field data-invalid={fieldState.invalid}>
                                                        <FieldLabel
                                                            htmlFor="password-sign-up"
                                                            className="text-xs font-semibold text-foreground uppercase tracking-wider"
                                                        >
                                                            Password
                                                        </FieldLabel>
                                                        <div className="relative">
                                                            <Input
                                                                {...field}
                                                                type={showPassword ? "text" : "password"}
                                                                id="password-sign-up"
                                                                className="w-full p-5 rounded-xl border border-border bg-card text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C4A84C]/40 focus:border-[#C4A84C] transition-all"
                                                                placeholder="••••••••"
                                                                autoComplete="current-password webauthn"
                                                                disabled={isSigningUp}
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
                                    <Button
                                        type="submit"
                                        disabled={isSigningUp || !isValid || !rulesMet}
                                        data-disabled={isSigningUp || !isValid || !rulesMet}
                                        className="flex gap-2 items-center justify-center w-full py-3 bg-[#C4A84C] hover:bg-[#B89840] text-[#1A1815] font-bold rounded-xl text-sm transition-colors shadow-md shadow-[#C4A84C]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none"
                                    >
                                        {isSigningUp ? (
                                            <Spinner className="h-5 w-5"/>
                                        ) : "Create your workspace"}
                                    </Button>
                                </div>
                                <p className="mt-7 text-center text-sm text-muted-foreground">
                                    Already have an account?{" "}
                                    <Link href="/sign-in" className="text-[#C4A84C] hover:text-[#8B7235] font-semibold transition-colors">Sign in</Link>
                                </p>
                            </div>
                        </div>
                    </form>
                )
            )}
        </>
    );
}
export default AuthForm
