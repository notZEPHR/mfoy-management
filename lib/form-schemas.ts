import z from "zod";
import {toLocalPhone} from "@/lib/utils";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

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

export const AcceptInviteSchema = z.object({
    name: z.string().min(2, "Full name must be at least 2 characters"),
    email: z.email("Invalid email address"),
    phone: z.string().regex(/^0\d{9}$/, "Phone number must start with 0 and contain 10 digits"),
    password: z.string().min(8, "Password must be at least 8 characters"),
});

export const UpdateUserSchema = z.object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.email("Invalid email address"),
    phone: z.string().regex(/^0\d{9}$/, "Phone number must start with 0 and contain 10 digits"),
    image: z.union([
        z.instanceof(File)
            .refine(
                (f) => ["image/png", "image/jpeg"].includes(f.type),
                { message: "Must be a PNG or JPEG image" }
            )
            .refine(
                file => file.size <= MAX_IMAGE_BYTES,
                { message: "Image must be under 5 MB" }
            ),
        z.url(),
    ]).nullable().optional(),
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
    category: z.enum(["bulk", "finishing", "electrical", "plumbing", "fittings", "tools", "others"]),
    typeId: z.string().min(1, "Select a type"),
    attributes: z.record(z.string(), z.string()).default({}),
    sku: z.string().min(2, "SKU must be at least 2 characters"),
    units: z.number().min(1, "Units must be at least 1"),
    measurement: z.enum(["kg", "pc", "bgs", "m", "lt"]),
    buyingPrice: z.number().min(1, "Buying price must be greater than 0"),
    sellingPrice: z.number().min(1, "Selling price must be greater than 0"),
    supplierId: z.string().min(2, "Supplier must be at least 2 characters"),
})

export const AddLodgeItemSchema = z.object({
    id: z.string().optional(),
    name: z.string().min(2, "Name must be at least 2 characters"),
    units: z.number().min(1, "Units must be at least 1"),
    reorderThreshold: z.int().min(0).nullable().default(null),
    replaceEveryDays: z.int().positive().nullable().default(null),
    lastReplacedAt: z.string().nullable().default(null),
    perCheckInUnits: z.int().positive().nullable().default(null),
})

export const LodgeRestockSchema = z.object({
    itemId: z.string().min(1, "Item is required"),
    quantity: z.number().min(1, "Quantity must be greater than 0"),
    unitCost: z.number().min(1, "Cost per unit must be greater than 0"),
    date: z.string().min(2, "Date must be at least 2 characters"),
})

export const SupplierSchema = z.object({
    id: z.string().optional(),
    name: z.string().min(2, "Name must be at least 2 characters"),
    contact: z.string().optional(),
    phone: z.string()
        .optional()
        .refine((val) => !val || val.trim() === "" || toLocalPhone(val) !== null, {
            message: "Enter a valid phone number (e.g. 0712345678)",
        }),
    email: z.string().optional(),
    region: z.string().min(1, "Region must have at least 2 characters"),
    country: z.enum(["TZ", "UG", "KE", "CHN"]),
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
    measurement: z.enum(["kg", "pc", "bgs", "m", "lt"]),
    total: z.number().optional(),
    date: z.string().min(2, "Date must be at least 2 characters"),
    status: z.enum(["completed", "pending"]).default("completed"),
})

export const ExpenseSchema = z.object({
    id: z.string().optional(),
    type: z.enum(["purchase", "expense", "salary"]),
    receiver: z.string().optional().nullable(),
    employeeId: z.string().optional().nullable(),
    amount: z.number().min(1, "Amount must be greater than 0"),
    date: z.string().min(2, "Date must be at least 2 characters"),
    description: z.string().optional(),
})

export const RestockSchema = z.object({
    inventoryItemId: z.string().min(2, "Inventory Id must be at least 2 characters"),
    supplierId: z.string().optional().nullable(),
    quantity: z.number().min(1, "Amount must be greater than 0"),
    date: z.string().min(2, "Date must be at least 2 characters"),
})

export const MemberSchema = z.object({
    id: z.string().optional(),
    organizationId: z.string().optional(),
    name: z.string().min(2, "Name must be at least 2 characters"),
    gender: z.enum(["male", "female"]),
    isUser: z.boolean(),
    email: z.email("Invalid email address").or(z.literal("")).optional(),
    phone: z.string().regex(/^0\d{9}$/, "Phone number must start with 0 and contain 10 digits"),
    role: z.enum(["owner", "admin", "member"]),
    position: z.string().min(2, "Position must be at least 2 characters"),
    isReceptionist: z.boolean().default(false),
    status: z.enum(["active", "on-leave"]),
    image: z.union([
        z.instanceof(File)
            .refine(
                file => ["image/png", "image/jpeg"].includes(file.type),
                { message: "File must be a PNG or JPEG image" }
            )
            .refine(
                file => file.size <= MAX_IMAGE_BYTES,
                { message: "Image must be under 5 MB" }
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
    status: z.enum(["checked-in", "reserved", "checked-out", "cancelled", "no-show"]),
    amount: z.number(),
    nights: z.number(),
    // The receptionist who handled the booking, and the shift it belonged to,
    // resolved from the roster. Optional at the schema level; the form enforces it.
    handledByStaffId: z.string().nullable().optional(),
    shiftId: z.string().nullable().optional(),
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

export const InvoiceSettingsSchema = z.object({
    businessAddress: z.string().optional(),
    businessTin: z.string().optional(),
    businessEmail: z.union([z.email("Invalid email address"), z.literal("")]).optional(),
    // 0 is allowed for non-VAT businesses.
    defaultTaxRate: z.number().min(0, "VAT can't be negative").max(100, "VAT can't exceed 100%"),
    defaultNotes: z.string().optional(),
    invoicePrefix: z.string().min(1, "Prefix is required").max(10, "Prefix is too long"),
})

export const PaymentAccountSchema = z.object({
    id: z.string().optional(),
    type: z.enum(["bank", "mobile"]),
    label: z.string().min(1, "A label is required"),
    accountName: z.string().optional(),
    number: z.string().min(1, "An account number is required"),
    showByDefault: z.boolean(),
})

export const InvoicedSaleSchema = z.object({
    customerName: z.string().min(1, "Customer name is required"),
    customerPhone: z.string().optional(),
    customerTin: z.string().optional(),
    date: z.string().min(1, "A date is required"),
    dueDate: z.string().min(1, "A due date is required"),
    status: z.enum(["completed", "pending"]),
    notes: z.string().optional(),
    lines: z.array(z.object({
        inventoryItemId: z.string().min(1, "Select a product"),
        quantity: z.number().min(1, "Quantity must be at least 1"),
    })).min(1, "Add at least one product"),
    paymentAccountIds: z.array(z.string()),
})