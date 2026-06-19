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
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.email("Invalid email address"),
    phone: z.string().regex(/^0\d{9}$/, "Phone number must start with 0 and contain 10 digits"),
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
    id: z.string().optional(),
    name: z.string().min(2, "Name must be at least 2 characters"),
    category: z.enum(["bulk", "finishing", "electrical", "plumbing", "fittings", "tools", "others"]).or(z.literal("")).refine(val => val !== "", {
        message: "Please select a category",
    }),
    units: z.coerce.number().min(1, "Units must be at least 1"),
    buyingPrice: z.coerce.number().min(1, "Buying price must be greater than 0"),
    sellingPrice: z.coerce.number().min(1, "Selling price must be greater than 0"),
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
    quantity: z.coerce.number().min(1, "Quantity must be greater than 0"),
    measurement: z.enum(["kg", "pc", "bgs", "m", "lt"]).or(z.literal("")).refine(val => val !== "", {
        message: "Please select a measurement type",
    }),
    total: z.coerce.string().optional(),
    date: z.string().min(2, "Date must be at least 2 characters"),
    status: z.enum(["completed", "pending"]).default("completed"),
})

export const ExpenseSchema = z.object({
    id: z.string().optional(),
    type: z.enum(["purchase", "expense", "salary"]).or(z.literal("")).refine(val => val !== "", {
        message: "Please select expense type",
    }),
    receiver: z.string().min(2, "Receiver name must be at least 2 characters"),
    amount: z.coerce.number().min(1, "Amount must be greater than 0"),
    date: z.string().min(2, "Date must be at least 2 characters"),
    description: z.string().optional(),
})

export const MemberSchema = z.object({
    id: z.string().optional(),
    organizationId: z.string().optional(),
    name: z.string().min(2, "Name must be at least 2 characters"),
    isUser: z.boolean(),
    email: z.email("Invalid email address").or(z.literal("")).optional(),
    phone: z.string().regex(/^0\d{9}$/, "Phone number must start with 0 and contain 10 digits"),
    role: z.enum(["owner", "administrator", "member"]).or(z.literal("")).optional(),
    status: z.enum(["active", "on-leave"]).or(z.literal("")).refine(val => val !== "", {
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
}).superRefine((data, ctx) => {
    if (data.isUser) {
        if (!data.email || data.email === "") {
            ctx.addIssue({
                code: "custom",
                message: "Email is required for app users",
                path: ["email"],
            })
        }
        if (!data.role) {
            ctx.addIssue({
                code: "custom",
                message: "Please select user role",
                path: ["role"],
            })
        }
    }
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

export const PasskeySchema = z.object({
    name: z.string().min(1, "Name must be at least 1 characters"),
});

export const TwoFactorSchema = z.object({
    password: z.string().min(8, "Password must be at least 8 characters"),
});

export const QrSchema = z.object({
    code: z.string().length(6, "Code must have 6 digits"),
});

export const BookingSchema = z.object({
    id: z.string().optional(),
    guestName: z.string().min(2, "Name must be at least 2 characters"),
    guestPhone: z.string().regex(/^0\d{9}$/, "Phone number must start with 0 and contain 10 digits"),
    from: z.string().min(2, "From must be at least 2 characters"),
    to: z.string().min(2, "To must be at least 2 characters"),
    roomId: z.string().min(2, "Room name must be at least 2 characters"),
    checkIn: z.string().min(2, "Date must be at least 2 characters"),
    checkOut: z.string().min(2, "Date must be at least 2 characters"),
    paymentMethod: z.enum(["cash", "bank", "mobile"]),
    status: z.enum(["checked-in", "reserved", "checked-out", "cancelled"]),
    amount: z.number(),
    nights: z.number(),
}).refine((data) => {
    return new Date(data.checkOut) > new Date(data.checkIn);
}, {
    message: "Check-out date must be after check-in date",
    path: ["checkOut"],
});

export const MaintenanceSchema = z.object({
    roomId: z.string(),
    type: z.enum(["plumbing", "electrical", "hvac", "carpentry", "other"]),
    note: z.string().optional(),
})

export const RoomSchema = z.object({
    id: z.string().optional(),
    number: z.string().min(1, "Room must be at least 1 number"),
    type: z.enum(["single", "self-contained"]),
    price: z.number().min(1, "Price must be greater than 0"),
    status: z.enum(["available", "occupied", "maintenance"])
})

export const OrganizationSchema = z.object({
    id: z.string().optional(),
    name: z.string().min(2, "Name must have at least 2 characters"),
    type: z.string().min(2, "Type must have at least 2 characters")
})