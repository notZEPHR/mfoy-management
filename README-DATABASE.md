# Babanse Management System — Database Schema Design

> Drizzle ORM schema definitions for Supabase (PostgreSQL). These tables extend the existing better-auth schema.
> Reference `drizzle/schema/auth-schema.ts` for the existing auth tables and syntax conventions.

---

## Table of Contents

1. [Conventions](#conventions)
2. [Schema: Supplier](#supplier)
3. [Schema: Inventory Item](#inventory-item)
4. [Schema: Sale](#sale)
5. [Schema: Expense](#expense)
6. [Schema: Invoice](#invoice)
7. [Schema: Invoice Item](#invoice-item)
8. [Schema: Room](#room)
9. [Schema: Maintenance Log](#maintenance-log)
10. [Schema: Booking](#booking)
11. [Schema: Payment](#payment)
12. [Schema: Notification](#notification)
13. [Schema: Notification Setting](#notification-setting)
14. [Relations](#relations)
15. [Index Summary](#index-summary)
16. [Migration Notes](#migration-notes)

---

## Conventions

These conventions match the existing `auth-schema.ts`:

- **IDs**: `text("id").primaryKey()` — use nanoid or UUID generation at the application layer
- **Timestamps**: `timestamp("created_at").defaultNow().notNull()` and `updated_at` with `.$onUpdate(() => new Date())`
- **Foreign Keys**: `.references(() => table.id, { onDelete: "cascade" })` for ownership, `{ onDelete: "set null" }` for soft references
- **Column naming**: snake_case in the database, camelCase in Drizzle definitions
- **Multi-tenancy**: Every business table has `organizationId` referencing `organization.id`
- **Audit trail**: `createdBy` referencing `user.id` on tables where tracking the actor matters

---

## Supplier

```typescript
import {
  pgTable,
  text,
  timestamp,
  integer,
  index,
} from "drizzle-orm/pg-core";
import { organization, user } from "./auth-schema";

export const supplier = pgTable(
  "supplier",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    contact: text("contact"),
    email: text("email"),
    phone: text("phone"),
    region: text("region").notNull(),
    country: text("country").notNull(), // "TZ" | "UG" | "KE"
    status: text("status").default("active").notNull(), // "active" | "inactive"
    since: timestamp("since").defaultNow().notNull(),
    createdBy: text("created_by").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("supplier_organizationId_idx").on(table.organizationId),
    index("supplier_status_idx").on(table.status),
    index("supplier_name_idx").on(table.name),
  ],
);
```

**Notes:**
- `totalPurchased` is NOT stored — it is computed via `SUM(expense.amount) WHERE type = 'purchase' AND supplier_id = this.id`
- `country` uses text with application-level enum validation (`"TZ"`, `"UG"`, `"KE"`)
- `since` represents the date the supplier relationship started

---

## Inventory Item

```typescript
export const inventoryItem = pgTable(
  "inventory_item",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    sku: text("sku").notNull(),
    category: text("category").notNull(), // "bulk" | "finishing" | "electrical" | "plumbing" | "tools" | "fittings" | "others"
    buyingPrice: integer("buying_price").notNull(), // in TSh (smallest unit)
    sellingPrice: integer("selling_price").notNull(), // in TSh (smallest unit)
    units: integer("units").default(0).notNull(),
    supplierId: text("supplier_id").references(() => supplier.id, {
      onDelete: "set null",
    }),
    status: text("status").default("in-stock").notNull(), // "in-stock" | "low-stock" | "out-of-stock"
    createdBy: text("created_by").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("inventoryItem_organizationId_idx").on(table.organizationId),
    index("inventoryItem_sku_idx").on(table.sku),
    index("inventoryItem_category_idx").on(table.category),
    index("inventoryItem_status_idx").on(table.status),
    index("inventoryItem_supplierId_idx").on(table.supplierId),
  ],
);
```

**Notes:**
- `sku` is indexed for search but NOT unique globally — it is unique per organization (enforce at app level or add a unique constraint on `(organization_id, sku)`)
- `buyingPrice` and `sellingPrice` are stored as integers in the smallest currency unit (TSh) to avoid floating-point issues
- `supplierId` is a proper FK to `supplier` table (replacing the denormalized text `supplier` field from the UI type)
- `status` is managed by the application based on `units` thresholds

---

## Sale

```typescript
export const sale = pgTable(
  "sale",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    date: timestamp("date").notNull(),
    inventoryItemId: text("inventory_item_id").references(
      () => inventoryItem.id,
      { onDelete: "set null" },
    ),
    productName: text("product_name").notNull(), // denormalized for display even if item is deleted
    category: text("category").notNull(), // "bulk" | "finishing" | "electrical" | "plumbing" | "tools" | "fittings" | "others"
    quantity: integer("quantity").notNull(),
    measurement: text("measurement").notNull(), // "kg" | "pc" | "bgs" | "m" | "lt"
    unitPrice: integer("unit_price").notNull(), // selling price at time of sale (snapshot)
    total: integer("total").notNull(), // unitPrice * quantity
    paymentMethod: text("payment_method").notNull(), // "cash" | "mobile" | "bank"
    status: text("status").default("completed").notNull(), // "completed" | "pending"
    invoiceId: text("invoice_id").references(() => invoice.id, {
      onDelete: "set null",
    }),
    createdBy: text("created_by").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("sale_organizationId_idx").on(table.organizationId),
    index("sale_date_idx").on(table.date),
    index("sale_inventoryItemId_idx").on(table.inventoryItemId),
    index("sale_status_idx").on(table.status),
    index("sale_invoiceId_idx").on(table.invoiceId),
  ],
);
```

**Notes:**
- `productName` and `category` are denormalized snapshots — the inventory item might be edited/deleted later, but the sale record should retain what was sold
- `unitPrice` is a snapshot of the selling price at the time of sale, not a live reference
- `total = unitPrice * quantity` — stored for query performance
- `invoiceId` links a sale to an invoice (many sales can belong to one invoice)

---

## Expense

A single table serves both **Hardware Expenses** and **Lodge Expenditures** — they are identical in structure and differentiated only by the organization they belong to.

```typescript
export const expense = pgTable(
  "expense",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    type: text("type").notNull(), // "purchase" | "expense" | "salary"
    date: timestamp("date").notNull(),
    receiver: text("receiver").notNull(), // name of payee
    supplierId: text("supplier_id").references(() => supplier.id, {
      onDelete: "set null",
    }), // set when type = "purchase"
    employeeId: text("employee_id").references(() => user.id, {
      onDelete: "set null",
    }), // set when type = "salary"
    amount: integer("amount").notNull(), // in TSh
    description: text("description"),
    createdBy: text("created_by").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("expense_organizationId_idx").on(table.organizationId),
    index("expense_type_idx").on(table.type),
    index("expense_date_idx").on(table.date),
    index("expense_supplierId_idx").on(table.supplierId),
    index("expense_employeeId_idx").on(table.employeeId),
  ],
);
```

**Notes:**
- `receiver` is always stored as text for display (denormalized name)
- `supplierId` is populated when `type = "purchase"` to enable aggregation (e.g., total purchased per supplier)
- `employeeId` is populated when `type = "salary"` to link salary payments to team members
- Both FKs use `onDelete: "set null"` so expense records survive if the supplier/user is removed

---

## Invoice

```typescript
export const invoice = pgTable(
  "invoice",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    invoiceNumber: text("invoice_number").notNull(), // e.g., "INV-2026-0542"
    issueDate: timestamp("issue_date").notNull(),
    dueDate: timestamp("due_date").notNull(),
    clientName: text("client_name").notNull(),
    clientAddress: text("client_address"),
    clientEmail: text("client_email"),
    paymentTerms: text("payment_terms"),
    status: text("status").default("Unpaid").notNull(), // "Paid" | "Unpaid"
    // Business details (issuer) — snapshot at time of creation
    businessName: text("business_name").notNull(),
    businessAddress: text("business_address"),
    businessTin: text("business_tin"), // Tax Identification Number
    businessEmail: text("business_email"),
    businessBankName: text("business_bank_name"),
    businessBankAccount: text("business_bank_account"),
    taxRate: integer("tax_rate").default(0).notNull(), // percentage (e.g., 18 for 18%)
    subtotal: integer("subtotal").notNull(), // sum of line items before tax
    taxAmount: integer("tax_amount").notNull(), // calculated tax
    totalAmount: integer("total_amount").notNull(), // subtotal + tax
    notes: text("notes"),
    createdBy: text("created_by").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("invoice_organizationId_idx").on(table.organizationId),
    index("invoice_invoiceNumber_idx").on(table.invoiceNumber),
    index("invoice_status_idx").on(table.status),
    index("invoice_issueDate_idx").on(table.issueDate),
    index("invoice_clientName_idx").on(table.clientName),
  ],
);
```

**Notes:**
- `invoiceNumber` should be unique per organization — enforce with app-level logic or a unique constraint on `(organization_id, invoice_number)`
- Business details are **snapshotted** at invoice creation time so invoices remain valid even if org settings change
- Monetary values stored as integers (TSh)

---

## Invoice Item

```typescript
export const invoiceItem = pgTable(
  "invoice_item",
  {
    id: text("id").primaryKey(),
    invoiceId: text("invoice_id")
      .notNull()
      .references(() => invoice.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    sku: text("sku"),
    quantity: integer("quantity").notNull(),
    unitPrice: integer("unit_price").notNull(), // in TSh
    total: integer("total").notNull(), // quantity * unitPrice
  },
  (table) => [index("invoiceItem_invoiceId_idx").on(table.invoiceId)],
);
```

**Notes:**
- Line items are deleted when the parent invoice is deleted (`onDelete: "cascade"`)
- `total = quantity * unitPrice` — stored for convenience
- No `organization_id` needed — it's implicitly scoped through the parent `invoice`

---

## Room

```typescript
export const room = pgTable(
  "room",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    number: text("number").notNull(), // room number, e.g., "101"
    type: text("type").notNull(), // "single" | "self-contained"
    price: integer("price").notNull(), // price per night in TSh
    status: text("status").default("available").notNull(), // "occupied" | "available" | "maintenance"
    createdBy: text("created_by").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("room_organizationId_idx").on(table.organizationId),
    index("room_status_idx").on(table.status),
    index("room_number_idx").on(table.number),
  ],
);
```

**Notes:**
- `number` should be unique per organization — consider a unique constraint on `(organization_id, number)`
- `guest`, `checkIn`, `checkOut` from the UI type are NOT stored on the room — they are derived from the active booking
- `price` is stored as integer in TSh
- `status` is synced by the application when bookings change state

---

## Maintenance Log

Tracks maintenance events on rooms.

```typescript
export const maintenanceLog = pgTable(
  "maintenance_log",
  {
    id: text("id").primaryKey(),
    roomId: text("room_id")
      .notNull()
      .references(() => room.id, { onDelete: "cascade" }),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    type: text("type").notNull(), // "plumbing" | "electrical" | "hvac" | "carpentry" | "other"
    note: text("note"),
    resolvedAt: timestamp("resolved_at"), // null = still in maintenance
    createdBy: text("created_by").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("maintenanceLog_roomId_idx").on(table.roomId),
    index("maintenanceLog_organizationId_idx").on(table.organizationId),
  ],
);
```

**Notes:**
- When a maintenance log is created, the room `status` should be set to `"maintenance"`
- When `resolvedAt` is set, the room can be returned to `"available"`
- `organizationId` is redundant (derivable from room) but included for efficient org-scoped queries

---

## Booking

```typescript
export const booking = pgTable(
  "booking",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    guestName: text("guest_name").notNull(),
    guestPhone: text("guest_phone").notNull(), // format: 0XXXXXXXXX
    originCity: text("origin_city").notNull(), // "from" field
    destinationCity: text("destination_city").notNull(), // "to" field
    roomId: text("room_id")
      .notNull()
      .references(() => room.id, { onDelete: "restrict" }),
    checkIn: timestamp("check_in").notNull(),
    checkOut: timestamp("check_out").notNull(),
    nights: integer("nights").notNull(), // calculated: checkOut - checkIn
    amount: integer("amount").notNull(), // calculated: room.price * nights, stored in TSh
    status: text("status").default("reserved").notNull(), // "checked-in" | "reserved" | "checked-out" | "cancelled"
    paymentMethod: text("payment_method").notNull(), // "cash" | "mobile" | "bank"
    createdBy: text("created_by").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("booking_organizationId_idx").on(table.organizationId),
    index("booking_roomId_idx").on(table.roomId),
    index("booking_status_idx").on(table.status),
    index("booking_checkIn_idx").on(table.checkIn),
    index("booking_guestName_idx").on(table.guestName),
  ],
);
```

**Notes:**
- `roomId` uses `onDelete: "restrict"` — a room cannot be deleted while it has bookings
- `nights` and `amount` are stored (not purely computed) for query performance and historical accuracy (room price may change)
- `originCity` / `destinationCity` map to the UI's `from` / `to` fields
- Status transitions: `reserved → checked-in → checked-out` or `reserved → cancelled`
- CHECK constraint (app level): `check_out > check_in`

---

## Payment

```typescript
export const payment = pgTable(
  "payment",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    bookingId: text("booking_id").references(() => booking.id, {
      onDelete: "set null",
    }),
    date: timestamp("date").notNull(),
    guestName: text("guest_name").notNull(), // denormalized for display
    amount: integer("amount").notNull(), // in TSh
    method: text("method").notNull(), // "cash" | "mobile" | "bank"
    createdBy: text("created_by").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("payment_organizationId_idx").on(table.organizationId),
    index("payment_bookingId_idx").on(table.bookingId),
    index("payment_date_idx").on(table.date),
    index("payment_guestName_idx").on(table.guestName),
  ],
);
```

**Notes:**
- `guestName` is denormalized — payments should be readable even if the booking is deleted
- `bookingId` links the payment to its source booking
- A booking may have multiple payments (partial payments, deposits)

---

## Notification

```typescript
export const notification = pgTable(
  "notification",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    type: text("type").notNull(), // "booking" | "payment" | "alert" | "checkout" | "staffSchema" | "maintenance"
    message: text("message").notNull(),
    read: boolean("read").default(false).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("notification_userId_idx").on(table.userId),
    index("notification_organizationId_idx").on(table.organizationId),
    index("notification_read_idx").on(table.read),
    index("notification_createdAt_idx").on(table.createdAt),
  ],
);
```

**Notes:**
- Notifications are per-user, per-organization
- `type` determines the icon and color in the UI
- `read` toggles the unread badge
- Consider periodic cleanup of old read notifications

---

## Notification Setting

```typescript
export const notificationSetting = pgTable(
  "notification_setting",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    key: text("key").notNull(), // e.g., "new_bookings", "low_stock_alerts"
    title: text("title").notNull(),
    description: text("description").notNull(),
    enabled: boolean("enabled").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("notificationSetting_organizationId_idx").on(table.organizationId),
  ],
);
```

**Notes:**
- `key` is a machine-readable identifier for the setting
- Default settings should be seeded when an organization is created
- Current keys: `"new_bookings"`, `"low_stock_alerts"`

---

## Relations

```typescript
import { relations } from "drizzle-orm";

// ── Supplier Relations ──
export const supplierRelations = relations(supplier, ({ one, many }) => ({
  organization: one(organization, {
    fields: [supplier.organizationId],
    references: [organization.id],
  }),
  createdByUser: one(user, {
    fields: [supplier.createdBy],
    references: [user.id],
  }),
  inventoryItems: many(inventoryItem),
  expenses: many(expense),
}));

// ── Inventory Item Relations ──
export const inventoryItemRelations = relations(
  inventoryItem,
  ({ one, many }) => ({
    organization: one(organization, {
      fields: [inventoryItem.organizationId],
      references: [organization.id],
    }),
    supplier: one(supplier, {
      fields: [inventoryItem.supplierId],
      references: [supplier.id],
    }),
    createdByUser: one(user, {
      fields: [inventoryItem.createdBy],
      references: [user.id],
    }),
    sales: many(sale),
  }),
);

// ── Sale Relations ──
export const saleRelations = relations(sale, ({ one }) => ({
  organization: one(organization, {
    fields: [sale.organizationId],
    references: [organization.id],
  }),
  inventoryItem: one(inventoryItem, {
    fields: [sale.inventoryItemId],
    references: [inventoryItem.id],
  }),
  invoice: one(invoice, {
    fields: [sale.invoiceId],
    references: [invoice.id],
  }),
  createdByUser: one(user, {
    fields: [sale.createdBy],
    references: [user.id],
  }),
}));

// ── Expense Relations ──
export const expenseRelations = relations(expense, ({ one }) => ({
  organization: one(organization, {
    fields: [expense.organizationId],
    references: [organization.id],
  }),
  supplier: one(supplier, {
    fields: [expense.supplierId],
    references: [supplier.id],
  }),
  employee: one(user, {
    fields: [expense.employeeId],
    references: [user.id],
    relationName: "expenseEmployee",
  }),
  createdByUser: one(user, {
    fields: [expense.createdBy],
    references: [user.id],
    relationName: "expenseCreator",
  }),
}));

// ── Invoice Relations ──
export const invoiceRelations = relations(invoice, ({ one, many }) => ({
  organization: one(organization, {
    fields: [invoice.organizationId],
    references: [organization.id],
  }),
  items: many(invoiceItem),
  sales: many(sale),
  createdByUser: one(user, {
    fields: [invoice.createdBy],
    references: [user.id],
  }),
}));

// ── Invoice Item Relations ──
export const invoiceItemRelations = relations(invoiceItem, ({ one }) => ({
  invoice: one(invoice, {
    fields: [invoiceItem.invoiceId],
    references: [invoice.id],
  }),
}));

// ── Room Relations ──
export const roomRelations = relations(room, ({ one, many }) => ({
  organization: one(organization, {
    fields: [room.organizationId],
    references: [organization.id],
  }),
  createdByUser: one(user, {
    fields: [room.createdBy],
    references: [user.id],
  }),
  bookings: many(booking),
  maintenanceLogs: many(maintenanceLog),
}));

// ── Maintenance Log Relations ──
export const maintenanceLogRelations = relations(
  maintenanceLog,
  ({ one }) => ({
    room: one(room, {
      fields: [maintenanceLog.roomId],
      references: [room.id],
    }),
    organization: one(organization, {
      fields: [maintenanceLog.organizationId],
      references: [organization.id],
    }),
    createdByUser: one(user, {
      fields: [maintenanceLog.createdBy],
      references: [user.id],
    }),
  }),
);

// ── Booking Relations ──
export const bookingRelations = relations(booking, ({ one, many }) => ({
  organization: one(organization, {
    fields: [booking.organizationId],
    references: [organization.id],
  }),
  room: one(room, {
    fields: [booking.roomId],
    references: [room.id],
  }),
  createdByUser: one(user, {
    fields: [booking.createdBy],
    references: [user.id],
  }),
  payments: many(payment),
}));

// ── Payment Relations ──
export const paymentRelations = relations(payment, ({ one }) => ({
  organization: one(organization, {
    fields: [payment.organizationId],
    references: [organization.id],
  }),
  booking: one(booking, {
    fields: [payment.bookingId],
    references: [booking.id],
  }),
  createdByUser: one(user, {
    fields: [payment.createdBy],
    references: [user.id],
  }),
}));

// ── Notification Relations ──
export const notificationRelations = relations(notification, ({ one }) => ({
  organization: one(organization, {
    fields: [notification.organizationId],
    references: [organization.id],
  }),
  user: one(user, {
    fields: [notification.userId],
    references: [user.id],
  }),
}));

// ── Notification Setting Relations ──
export const notificationSettingRelations = relations(
  notificationSetting,
  ({ one }) => ({
    organization: one(organization, {
      fields: [notificationSetting.organizationId],
      references: [organization.id],
    }),
  }),
);

// ── Extended Organization Relations ──
// Add these to the existing organizationRelations or create a new one:
// organization.suppliers, organization.inventoryItems, organization.sales,
// organization.expenses, organization.invoices, organization.rooms,
// organization.bookings, organization.payments, organization.notifications,
// organization.notificationSettings, organization.maintenanceLogs
```

---

## Index Summary

| Table | Index Name | Column(s) | Purpose |
|-------|-----------|-----------|---------|
| supplier | supplier_organizationId_idx | organization_id | Multi-tenant query scoping |
| supplier | supplier_status_idx | status | Filter by active/inactive |
| supplier | supplier_name_idx | name | Search by name |
| inventory_item | inventoryItem_organizationId_idx | organization_id | Multi-tenant query scoping |
| inventory_item | inventoryItem_sku_idx | sku | Search by SKU |
| inventory_item | inventoryItem_category_idx | category | Filter by category |
| inventory_item | inventoryItem_status_idx | status | Filter by stock status |
| inventory_item | inventoryItem_supplierId_idx | supplier_id | Join to supplier |
| sale | sale_organizationId_idx | organization_id | Multi-tenant query scoping |
| sale | sale_date_idx | date | Filter/sort by date, monthly aggregations |
| sale | sale_inventoryItemId_idx | inventory_item_id | Join to inventory |
| sale | sale_status_idx | status | Filter by status |
| sale | sale_invoiceId_idx | invoice_id | Join to invoice |
| expense | expense_organizationId_idx | organization_id | Multi-tenant query scoping |
| expense | expense_type_idx | type | Filter by expense type |
| expense | expense_date_idx | date | Filter/sort by date, monthly aggregations |
| expense | expense_supplierId_idx | supplier_id | Join for purchase expenses |
| expense | expense_employeeId_idx | employee_id | Join for salary expenses |
| invoice | invoice_organizationId_idx | organization_id | Multi-tenant query scoping |
| invoice | invoice_invoiceNumber_idx | invoice_number | Search by invoice number |
| invoice | invoice_status_idx | status | Filter by paid/unpaid |
| invoice | invoice_issueDate_idx | issue_date | Filter/sort by date |
| invoice | invoice_clientName_idx | client_name | Search by client |
| invoice_item | invoiceItem_invoiceId_idx | invoice_id | Join to parent invoice |
| room | room_organizationId_idx | organization_id | Multi-tenant query scoping |
| room | room_status_idx | status | Filter by availability |
| room | room_number_idx | number | Search by room number |
| maintenance_log | maintenanceLog_roomId_idx | room_id | Join to room |
| maintenance_log | maintenanceLog_organizationId_idx | organization_id | Multi-tenant query scoping |
| booking | booking_organizationId_idx | organization_id | Multi-tenant query scoping |
| booking | booking_roomId_idx | room_id | Join to room |
| booking | booking_status_idx | status | Filter by booking status |
| booking | booking_checkIn_idx | check_in | Filter/sort by date, monthly queries |
| booking | booking_guestName_idx | guest_name | Search by guest name |
| payment | payment_organizationId_idx | organization_id | Multi-tenant query scoping |
| payment | payment_bookingId_idx | booking_id | Join to booking |
| payment | payment_date_idx | date | Filter/sort by date, monthly aggregations |
| payment | payment_guestName_idx | guest_name | Search by guest name |
| notification | notification_userId_idx | user_id | Per-user notification queries |
| notification | notification_organizationId_idx | organization_id | Multi-tenant query scoping |
| notification | notification_read_idx | read | Unread count queries |
| notification | notification_createdAt_idx | created_at | Sort by time |
| notification_setting | notificationSetting_organizationId_idx | organization_id | Multi-tenant query scoping |

---

## Migration Notes

1. **Required imports** — Add `boolean` to the imports in auth-schema.ts (already imported). New schema files need: `pgTable`, `text`, `timestamp`, `integer`, `boolean`, `index` from `drizzle-orm/pg-core`.

2. **Schema file structure** — Create a new file `drizzle/schema/business-schema.ts` for all business tables. Update `drizzle/schema.ts` to re-export:
   ```typescript
   export * from "@/drizzle/schema/auth-schema"
   export * from "@/drizzle/schema/business-schema"
   ```

3. **Run migration** after schema creation:
   ```bash
   npx drizzle-kit generate
   npx drizzle-kit migrate
   ```

4. **Seed data** — When creating a new organization, seed default notification settings (`new_bookings`, `low_stock_alerts`).

5. **Unique constraints to consider adding**:
   - `(organization_id, sku)` on `inventory_item` — unique SKU per org
   - `(organization_id, number)` on `room` — unique room number per org
   - `(organization_id, invoice_number)` on `invoice` — unique invoice number per org

6. **RLS (Row Level Security)** — If using Supabase RLS, ensure policies scope all queries by `organization_id` matching the user's active organization from their session.

7. **Monetary values** — All prices and amounts are stored as `integer` in the smallest currency unit (Tanzanian Shillings). The application layer handles formatting (e.g., `formatCurrency()` in `lib/utils.ts`).

8. **Timestamps** — All `date` fields that were `string` in the UI types are stored as proper `timestamp` columns in the database. The application converts between JS Date objects and display strings.

9. **Forward references** — The `sale` table references `invoice`, but both are defined in the same file. Drizzle handles forward references via arrow functions in `.references(() => invoice.id)`.
