import z from "zod";

export const SignUpSchema = z.object({
    firstName: z.string().min(2, "First name must be at least 2 characters"),
    lastName: z.string().min(2, "Last name must be at least 2 characters"),
    email: z.email("Invalid email address"),
    organizationName: z.string().min(2, "Organization name must be at least 2 characters"),
    organizationType: z.enum(["hardware", "lodge"]).or(z.literal("")).refine(val => val !== "", {
        message: "Please select an organization type",
    }),
    password: z.string().min(8, "Password must be at least 8 characters"),
    phone: z.string().regex(/^0\d{9}$/, "Phone number must start with 0 and contain 10 digits")
});

export const UpdateUserSchema = z.object({
    firstName: z.string().min(2, "First name must be at least 2 characters"),
    lastName: z.string().min(2, "Last name must be at least 2 characters"),
    email: z.email("Invalid email address"),
    phone: z.string().regex(/^0\d{9}$/, "Phone number must start with 0 and contain 10 digits"),
    role: z.string().min(2, "Role must be at least 2 characters"),
});

export const SignInSchema = z.object({
    email: z.email("Invalid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
});

export const ForgotPasswordSchema = z.object({
    email: z.email("Invalid email address"),
});

export const PasswordResetSchema = z.object({
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(8, "Password must be at least 8 characters"),
}).refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
});

export const AddItemSchema = z.object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    category: z.string().min(2, "Category must be at least 2 characters"),
    units: z.string().min(1, "Units must be at least 1"),
    buyingPrice: z.number().min(1, "Buying price must be greater than 0"),
    sellingPrice: z.number().min(1, "Selling price must be greater than 0"),
    supplier: z.string().min(2, "Supplier must be at least 2 characters"),
})

export const SupplierSchema = z.object({
    id: z.string().optional(),
    name: z.string().min(2, "Name must be at least 2 characters"),
    contact: z.string().optional(),
    phone: z.string().optional(),
    email: z.string().optional(),
    region: z.string().min(1, "Region must have at least 2 characters"),
    country: z.enum(["TZ", "UG", "KE"]).or(z.literal("")).refine(val => val !== "", {
        message: "Please select a country",
    }),
    status: z.enum(["active", "inactive"]).default("active"),
})

export const ImportSchema = z.object({
    file: z.instanceof(File, { message: "Please select a file" })
        .refine(
            file => ["application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"].includes(file.type),
            { message: "File must be a valid Excel file (.xls or .xlsx)" }
        )
        .nullable()
        .refine(val => val !== null, { message: "Please select a file" })
})

export const SalesSchema = z.object({
    id: z.string().optional(),
    product: z.string().min(2, "Product name must be at least 2 characters"),
    quantity: z.number().min(1, "Quantity must be greater than 0"),
    measurement: z.enum(["kg", "pc", "bgs", "m", "lt"]).or(z.literal("")).refine(val => val !== "", {
        message: "Please select a measurement type",
    }),
    amount: z.number().min(1, "Amount must be greater than 0"),
    date: z.string().min(2, "Date must be at least 2 characters"),
    status: z.enum(["completed", "pending"]).default("completed"),
})

export const ExpenseSchema = z.object({
    id: z.string().optional(),
    type: z.enum(["purchase", "expense"]).or(z.literal("")).refine(val => val !== "", {
        message: "Please select expense type",
    }),
    receiver: z.string().min(2, "Receiver name must be at least 2 characters"),
    amount: z.number().min(1, "Amount must be greater than 0"),
    date: z.string().min(2, "Date must be at least 2 characters"),
    description: z.string().optional(),
})

export const MemberSchema = z.object({
    id: z.string().optional(),
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.email("Invalid email address"),
    role: z.enum(["administrator", "manager", "member"]).or(z.literal("")).refine(val => val !== "", {
        message: "Please select user role",
    }),
    status: z.enum(["active", "inactive"]).or(z.literal("")).refine(val => val !== "", {
        message: "Please select user status",
    }),
    image: z.union([
        z.instanceof(File)
            .refine(
                file => ["image/png", "image/jpeg"].includes(file.type),
                { message: "File must be a PNG or JPEG image" }
            ),
        z.url({ message: "Invalid image URL" }),
    ])
        .nullable()
        .optional()
})

export const GeneralSettingsSchema = z.object({
    id: z.string().optional(),
    name: z.string().min(2, "Name must be at least 2 characters")
})

export const UpdatePasswordSchema = z.object({
    currentPassword: z.string().min(8, "Password must be at least 8 characters"),
    newPassword: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(8, "Password must be at least 8 characters"),
}).refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
});