import z from "zod";

export const SignUpSchema = z.object({
    firstName: z
        .string()
        .min(2, "First name must be at least 2 characters"),
    lastName: z
        .string()
        .min(2, "Last name must be at least 2 characters"),
    email: z.email("Invalid email address"),
    organizationName: z
        .string()
        .min(2, "Organization name must be at least 2 characters"),
    organizationType: z
        .enum(["hardware", "lodge"]),
    password: z
        .string()
        .min(8, "Password must be at least 8 characters"),
    phone: z
        .string()
        .regex(/^0\d{9}$/, "Phone number must start with 0 and contain 10 digits")
});

export const SignInSchema = z.object({
    email: z.email("Invalid email address"),
    password: z
        .string()
        .min(8, "Password must be at least 8 characters"),
});

export const ForgotPasswordSchema = z.object({
    email: z.email("Invalid email address"),
});

export const PasswordResetSchema = z.object({
    password: z
        .string()
        .min(8, "Password must be at least 8 characters"),
    confirmPassword: z
        .string()
        .min(8, "Password must be at least 8 characters"),
}).refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
});