# Babanse Management System — Database Reference Guide

> This document provides a comprehensive overview of the Babanse Management System's data models, relationships, business rules, and application behavior. It is intended to give a database engineer everything needed to design and implement the database layer.

---

## Table of Contents

1. [System Overview](#system-overview)
2. [Tech Stack](#tech-stack)
3. [Organization Types](#organization-types)
4. [Existing Auth Schema (already in database)](#existing-auth-schema)
5. [Data Entities — Hardware Organization](#data-entities--hardware-organization)
6. [Data Entities — Lodge Organization](#data-entities--lodge-organization)
7. [Data Entities — Shared / Workspace](#data-entities--shared--workspace)
8. [Enum / Union Types Reference](#enum--union-types-reference)
9. [Form Validation Schemas](#form-validation-schemas)
10. [Entity Relationships Diagram (textual)](#entity-relationships-diagram)
11. [Business Rules & Computed Fields](#business-rules--computed-fields)
12. [Scheduled Jobs (external)](#scheduled-jobs-external)
13. [Dashboard Aggregations](#dashboard-aggregations)
14. [Feature Roadmap (planned tables)](#feature-roadmap)

---

## System Overview

Babanse is a multi-tenant business management platform supporting two organization types:

- **Hardware** — A hardware/building-supply store management system (inventory, suppliers, sales, expenses, invoices)
- **Lodge** — A hotel/hospitality management system (rooms, bookings, payments, expenditures)

Each user can belong to multiple organizations. Each organization is scoped to one type. All business data is organization-scoped (multi-tenant).

Authentication is handled by **better-auth** with the organization plugin. The auth schema already exists in the database and is managed by better-auth's Drizzle adapter.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js (App Router) |
| Database | Supabase (PostgreSQL) |
| ORM | Drizzle ORM (`drizzle-orm/postgres-js`) |
| Auth | better-auth with organization plugin |
| Validation | Zod |
| DB Driver | `postgres` (postgres.js, Transaction pool mode, `prepare: false`) |
| Migrations | drizzle-kit (`./drizzle/migrations`) |

**Drizzle Config:**
- Schema file: `./drizzle/schema.ts` (re-exports from `./drizzle/schema/auth-schema.ts`)
- Migrations output: `./drizzle/migrations`
- Dialect: `postgresql`

---

## Organization Types

```typescript
type OrganizationType = "hardware" | "lodge"
```

Organizations are color-coded in the UI:
- Hardware: `#5C7A58` (green)
- Lodge: `#C4A84C` (gold)

Each organization has a unique slug generated from the name (`name.toLowerCase().replace(/\s+/g, "-")`).

---

## Existing Auth Schema

These tables **already exist** in the database, managed by better-auth. They are defined in `drizzle/schema/auth-schema.ts`. New business tables should reference these but NOT modify them.

### `user`
| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| id | text | PK | |
| name | text | NOT NULL | Full name (firstName + lastName) |
| email | text | NOT NULL, UNIQUE | |
| email_verified | boolean | NOT NULL, DEFAULT false | |
| image | text | NULLABLE | Profile image URL |
| created_at | timestamp | NOT NULL, DEFAULT now() | |
| updated_at | timestamp | NOT NULL, auto-update | |
| phone | text | NULLABLE | Custom field. Format: `0XXXXXXXXX` (10 digits, stored raw; normalized to `255XXXXXXXXX` for Tanzania on display) |

### `session`
| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| id | text | PK | |
| expires_at | timestamp | NOT NULL | 30 min expiry |
| token | text | NOT NULL, UNIQUE | |
| created_at | timestamp | NOT NULL, DEFAULT now() | |
| updated_at | timestamp | NOT NULL, auto-update | |
| ip_address | text | NULLABLE | |
| user_agent | text | NULLABLE | |
| user_id | text | NOT NULL, FK → user.id ON DELETE CASCADE | |
| active_organization_id | text | NULLABLE | Set on login from member record |

**Indexes:** `session_userId_idx` on `user_id`

### `account`
| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| id | text | PK | |
| account_id | text | NOT NULL | |
| provider_id | text | NOT NULL | `"credential"` for email/password |
| user_id | text | NOT NULL, FK → user.id ON DELETE CASCADE | |
| access_token | text | NULLABLE | |
| refresh_token | text | NULLABLE | |
| id_token | text | NULLABLE | |
| access_token_expires_at | timestamp | NULLABLE | |
| refresh_token_expires_at | timestamp | NULLABLE | |
| scope | text | NULLABLE | |
| password | text | NULLABLE | Hashed password |
| created_at | timestamp | NOT NULL, DEFAULT now() | |
| updated_at | timestamp | NOT NULL, auto-update | |

**Indexes:** `account_userId_idx` on `user_id`

### `organization`
| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| id | text | PK | |
| name | text | NOT NULL | Display name |
| slug | text | NOT NULL, UNIQUE | URL-safe identifier |
| logo | text | NULLABLE | |
| created_at | timestamp | NOT NULL | |
| metadata | text | NULLABLE | JSON string |
| type | text | NOT NULL | `"hardware"` or `"lodge"` |

**Indexes:** `organization_slug_uidx` (unique) on `slug`

### `member`
| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| id | text | PK | |
| organization_id | text | NOT NULL, FK → organization.id ON DELETE CASCADE | |
| user_id | text | NOT NULL, FK → user.id ON DELETE CASCADE | |
| role | text | NOT NULL, DEFAULT `"member"` | `"administrator"`, `"manager"`, or `"member"` |
| created_at | timestamp | NOT NULL | |

**Indexes:** `member_organizationId_idx` on `organization_id`, `member_userId_idx` on `user_id`

### `invitation`
| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| id | text | PK | |
| organization_id | text | NOT NULL, FK → organization.id ON DELETE CASCADE | |
| email | text | NOT NULL | |
| role | text | NULLABLE | |
| status | text | NOT NULL, DEFAULT `"pending"` | |
| expires_at | timestamp | NOT NULL | |
| created_at | timestamp | NOT NULL, DEFAULT now() | |
| inviter_id | text | NOT NULL, FK → user.id ON DELETE CASCADE | |

**Indexes:** `invitation_organizationId_idx` on `organization_id`, `invitation_email_idx` on `email`

### `verification`
| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| id | text | PK | |
| identifier | text | NOT NULL | |
| value | text | NOT NULL | |
| expires_at | timestamp | NOT NULL | |
| created_at | timestamp | NOT NULL, DEFAULT now() | |
| updated_at | timestamp | NOT NULL, auto-update | |

**Indexes:** `verification_identifier_idx` on `identifier`

---

## Data Entities — Hardware Organization

### 1. Inventory Item

Represents a product/SKU in the hardware store.

```typescript
type Inventory = {
    id: string;
    name: string;          // Product name, min 2 chars
    sku: string;           // Stock Keeping Unit code (e.g., "MLW-2804-20")
    category: Categories;  // "bulk" | "finishing" | "electrical" | "plumbing" | "tools" | "fittings" | "others"
    buyingPrice: number;   // Cost price, must be > 0
    sellingPrice: number;  // Retail price, must be > 0
    units: number;         // Current stock quantity, must be >= 1 on creation
    supplier: string;      // Supplier name (denormalized text — should become FK to supplier)
    status: InventoryStatus; // "in-stock" | "low-stock" | "out-of-stock"
}
```

**UI Operations:** Create, Read (table with search by name/SKU/category), Update, Delete
**Filters:** By status (all, in-stock, low-stock, out-of-stock)
**Pagination:** 10 items per page
**Organization-scoped:** Yes (hardware orgs only)

---

### 2. Supplier

Represents a vendor/supplier for the hardware store.

```typescript
type Supplier = {
    id: string;
    name: string;           // Company name, min 2 chars
    contact: string;        // Contact person name (optional)
    email: string;          // Email address (optional)
    phone: string;          // Phone number (optional)
    region: string;         // Geographic region (e.g., "Arusha", "Dar es salaam"), min 1 char
    country: Countries;     // "TZ" | "UG" | "KE"
    totalPurchased: number; // Running total of purchase amount (computed/aggregated)
    status: Status;         // "active" | "inactive"
    since: string;          // Date string when partnership started
}
```

**UI Operations:** Create, Read (table with search by name/contact), Update, Delete (with confirmation)
**Extra Features:** Send email (mailto link), Export to Excel, Import from CSV/Excel
**Organization-scoped:** Yes (hardware orgs only)

---

### 3. Sale Transaction

Represents an individual sale of a product.

```typescript
type SaleTransaction = {
    id: string;
    date: string;              // Sale date
    product: string;           // Product name (should reference inventory item)
    category: Categories;      // Product category
    quantity: number;          // Quantity sold, must be > 0
    measurement: string;       // "kg" | "pc" | "bgs" | "m" | "lt"
    total: number;             // Total amount (auto-calculated: sellingPrice x quantity)
    payment: string;           // Payment method used (cash, card, invoice, etc.)
    status: SaleStatus;        // "completed" | "pending"
}
```

**UI Operations:** Create, Read (table with checkbox selection), Update
**Filters:** Search by product/payment/status, filter by month
**Bulk Operations:** Multi-select for invoice generation
**Auto-calculation:** `total = inventory_item.sellingPrice x quantity`
**Organization-scoped:** Yes (hardware orgs only)

---

### 4. Expense Transaction (Hardware)

Represents an outgoing payment (purchase, operating expense, or salary).

```typescript
type ExpenseTransaction = {
    id: string;
    type: ExpenseType;     // "purchase" | "expense" | "salary"
    date: string;          // Expense date
    receiver: string;      // Payee — supplier name (for purchase), employee name (for salary), or free text
    description: string;   // Optional note
    amount: number;        // Amount paid, must be > 0
}
```

**UI Operations:** Create, Read (table with search and month filter), Update, View description
**Receiver Logic:**
- If `type = "purchase"` → receiver dropdown populated from suppliers list
- If `type = "salary"` → receiver dropdown populated from team members list
- If `type = "expense"` → free text input
**Organization-scoped:** Yes (hardware orgs only)

---

### 5. Invoice

Represents a generated invoice for a client.

```typescript
interface Invoice {
    number: string;            // Invoice number (e.g., "INV-2026-0542")
    issueDate: string;         // Date issued
    dueDate: string;           // Payment due date
    paymentTerms: string;      // Payment terms description
    status: InvoiceStatus;     // "Paid" | "Unpaid"
    business: InvoiceBusiness; // Issuing business details (embedded)
    items: InvoiceItem[];      // Line items (embedded array)
    taxRate: number;           // Tax percentage
    notes?: string;            // Optional notes
}

interface InvoiceBusiness {
    name: string;
    address: string;
    tin: string;              // Tax Identification Number
    email: string;
    bankName: string;
    bankAccount: string;
}

interface InvoiceItem {
    name: string;
    sku?: string;
    qty: number;
    unitPrice: number;
}
```

**Current UI (simplified table view):** ref, date, client (name), amount, due, items count
**Organization-scoped:** Yes (hardware orgs only)

---

## Data Entities — Lodge Organization

### 6. Room

Represents a physical room in the lodge.

```typescript
type Room = {
    id: string;
    number: string;        // Room number (e.g., "101", "201")
    type: RoomType;        // "single" | "self-contained"
    price: string;         // Price per night (stored as string in UI, should be numeric in DB)
    status: RoomStatus;    // "occupied" | "available" | "maintenance"
    guest?: string;        // Current guest name (when occupied)
    checkIn?: string;      // Current guest check-in date
    checkOut?: string;     // Current guest expected check-out date
}
```

**UI Operations:** Create, Read (card grid with status filters), Update
**Filters:** By status (all, available, occupied, maintenance)
**Maintenance:** Separate form with type (`"plumbing"` | `"electrical"` | `"hvac"` | `"carpentry"` | `"other"`) and optional note
**Organization-scoped:** Yes (lodge orgs only)

---

### 7. Booking

Represents a guest reservation/stay.

```typescript
type Booking = {
    id: string;
    guest: string;             // Guest full name, min 2 chars
    phone: string;             // Guest phone, format: 0XXXXXXXXX
    from: string;              // Origin city/town, min 2 chars
    to: string;                // Destination city/town, min 2 chars
    room: string;              // Room identifier (should reference room)
    checkIn: string;           // Check-in date
    checkOut: string;          // Check-out date (must be after checkIn)
    nights: number;            // Calculated: checkOut - checkIn in days
    amount: number;            // Calculated: room.price x nights
    status: string;            // "checked-in" | "reserved" | "checked-out" | "cancelled"
    method: PaymentMethod;     // "cash" | "mobile" | "bank"
}
```

**UI Operations:** Create, Read (table with search and month filter), Update, Cancel (with confirmation)
**Actions:** Check In (reserved → checked-in), Check Out (checked-in → checked-out), Cancel (reserved → cancelled)
**Auto-calculations:**
- `nights = daysBetween(checkOut, checkIn)`
- `amount = room.price x nights`
**Validation:** `checkOut > checkIn`
**Organization-scoped:** Yes (lodge orgs only)

---

### 8. Payment (Lodge)

Represents a payment received from a guest.

```typescript
type Payment = {
    id: string;
    date: string;          // Payment date
    guest: string;         // Guest name
    amount: number;        // Amount paid
    method: string;        // "cash" | "mobile" | "bank"
}
```

**UI Operations:** Read (table with search and month filter), View receipt
**Note:** Payments are linked to bookings. Currently no direct create/update in UI — they are generated from bookings.
**Organization-scoped:** Yes (lodge orgs only)

---

### 9. Expenditure (Lodge)

Identical structure to Hardware Expense Transaction. Same form component is reused.

```typescript
// Same as ExpenseTransaction
type Expenditure = {
    id: string;
    type: ExpenseType;     // "purchase" | "expense" | "salary"
    date: string;
    receiver: string;
    description: string;
    amount: number;
}
```

**Organization-scoped:** Yes (lodge orgs only)

---

## Data Entities — Shared / Workspace

### 10. Team Member (Extended from auth `member`)

The existing `member` table handles organization membership, but the UI displays richer team member data.

```typescript
type Member = {
    id: string;
    organization: string;  // Organization name
    name: string;          // Full name, min 2 chars
    email?: string;        // Email address
    phone: string;         // Phone, format: 0XXXXXXXXX
    role: string;          // "administrator" | "manager" | "member"
    status: string;        // "active" | "pending" (mapped from invitation status)
    joined: string;        // Join date
    lastActive: string;    // Last activity timestamp
    image?: string;        // Profile image (PNG/JPEG, or URL)
}
```

**Note:** Most of this data comes from joining `member` + `user` tables. The `lastActive` would need to be tracked separately or derived from session data.

**UI Operations:** Invite (sends invitation), Read (card grid with search), Edit role
**Organization-scoped:** Yes (all orgs)

---

### 11. Notification Settings

Per-organization notification preferences.

```typescript
type NotificationSetting = {
    id: string;
    title: string;           // Setting name
    description: string;     // Human-readable description
    isSwitched: boolean;     // Enabled/disabled
}
```

**Current Settings:**
- "New bookings" — When a reservation is confirmed
- "Low stock alerts" — When inventory drops below reorder point

---

### 12. Notifications / Activity Feed

```typescript
type Notification = {
    id: string;
    type: string;      // "booking" | "payment" | "alert" | "checkout" | "staffSchema" | "maintenance"
    message: string;   // Human-readable message
    time: string;      // Relative timestamp
    read: boolean;     // Read/unread status
}
```

---

## Enum / Union Types Reference

All enum types from `types/utils.ts`:

```typescript
type Status = "active" | "inactive"
type SaleStatus = "completed" | "pending"
type InventoryStatus = "in-stock" | "low-stock" | "out-of-stock"
type Countries = "TZ" | "UG" | "KE"
type Measurements = "kg" | "pc" | "bgs" | "m" | "lt"
type Categories = "bulk" | "finishing" | "electrical" | "plumbing" | "tools" | "fittings" | "others"
type ExpenseType = "purchase" | "expense" | "salary"
type Roles = "administrator" | "manager" | "member"
type RoomStatus = "occupied" | "available" | "maintenance"
type BookingStatus = "checked-in" | "reserved" | "checked-out" | "cancelled"
type RoomType = "single" | "self-contained"
type PaymentMethod = "cash" | "mobile" | "bank"
type InvoiceStatus = "Paid" | "Unpaid"
type MaintenanceType = "plumbing" | "electrical" | "hvac" | "carpentry" | "other"
type OrganizationType = "hardware" | "lodge"
```

---

## Form Validation Schemas

From `lib/form-schemas.ts` — these define the validation rules that the database constraints should support:

| Schema | Fields | Key Validations |
|--------|--------|-----------------|
| **SignUpSchema** | firstName, lastName, email, organizationName, organizationType, password, phone | min 2 chars names, valid email, password min 8, phone `^0\d{9}$` |
| **UpdateUserSchema** | firstName, lastName, email, phone, role | Same as above |
| **AddItemSchema** | name, category, units, buyingPrice, sellingPrice, supplier | units >= 1, prices > 0 |
| **SupplierSchema** | name, contact?, phone?, email?, region, country, status | country enum, status default "active" |
| **SalesSchema** | product, quantity, measurement, total?, date, status | qty > 0, measurement enum |
| **ExpenseSchema** | type, receiver, amount, date, description? | type enum, amount > 0 |
| **BookingSchema** | name, phone, from, to, room, checkIn, checkOut, method, status, amount, nights | checkOut > checkIn, method/status enums |
| **RoomSchema** | number, type, price, status | price > 0, type/status enums |
| **MemberSchema** | name, email, phone, role, status, image? | role/status enums |
| **GeneralSettingsSchema** | name | min 2 chars |
| **OrganizationSchema** | name, type | min 2 chars |
| **MaintenanceSchema** | type, note? | type enum |

---

## Entity Relationships Diagram

```
┌──────────────────────────────────────────────────────────┐
│                    AUTH TABLES (existing)                  │
│                                                          │
│  user ──1:N──> session                                   │
│  user ──1:N──> account                                   │
│  user ──1:N──> member ──N:1──> organization               │
│  user ──1:N──> invitation ──N:1──> organization           │
└──────────────────────────────────────────────────────────┘
          │                            │
          │ (user_id)                  │ (organization_id)
          ▼                            ▼
┌─────────────────────┐  ┌────────────────────────────────────────────┐
│ HARDWARE ORG TABLES  │  │ LODGE ORG TABLES                          │
│                     │  │                                            │
│ supplier ──1:N──>   │  │ room ──1:N──> booking ──1:N──> payment     │
│   inventory_item    │  │                                            │
│   expense (purchase)│  │ expenditure (same structure as expense)     │
│                     │  │                                            │
│ inventory_item      │  │ maintenance_log (for room maintenance)      │
│   ──1:N──> sale     │  │                                            │
│   ──1:N──> invoice_ │  └────────────────────────────────────────────┘
│            item     │
│                     │
│ sale ──N:1──>       │
│   invoice           │
│                     │
│ expense             │
│   (salary → user)   │
│   (purchase →       │
│    supplier)        │
└─────────────────────┘

ALL business tables have: organization_id FK → organization.id
Some have: created_by FK → user.id (audit trail)
```

---

## Business Rules & Computed Fields

### Inventory Status Rules
- `units > threshold` → `"in-stock"` (threshold TBD, currently manual)
- `units > 0 AND units <= threshold` → `"low-stock"`
- `units = 0` → `"out-of-stock"`

### Sale Total Calculation
- `total = inventory_item.sellingPrice x quantity`

### Booking Calculations
- `nights = DATEDIFF(checkOut, checkIn)`
- `amount = room.price x nights`
- Status transitions: `reserved → checked-in → checked-out` or `reserved → cancelled`

### Supplier Total Purchased
- Aggregated from expenses where `type = "purchase"` and `receiver = supplier`

### Room Status Sync
- When a booking is `checked-in`, the room status becomes `"occupied"` with guest info
- When a booking is `checked-out`, the room becomes `"available"` (guest info cleared)
- Room can be manually set to `"maintenance"`

### Currency
- All monetary values are in **Tanzanian Shillings (TSh)**
- Display format: `TSh X.XXM` for millions, `TSh X,XXX` otherwise

### Phone Number Format
- Stored as: `0XXXXXXXXX` (10 digits starting with 0)
- Normalized for international use: `255XXXXXXXXX` (Tanzania country code)

---

## Scheduled Jobs (external)

### Lodge supply reminders

The daily low-stock / replacement SMS digest is **not scheduled from this repo**. The cron
lives in the **Upstash QStash console** and is configured by hand. Nothing in the codebase
creates it, so it will not exist in a new environment until someone creates it there — if
reminders are silent, check this first.

| | |
|---|---|
| Destination | `https://<deployed-domain>/api/cron/reminders` (`POST`, no body) |
| Cron | `0 8 * * *` with timezone `Africa/Dar_es_Salaam` — **08:00 local** |
| Retries | 3 |
| Handler | [`app/api/cron/reminders/route.ts`](app/api/cron/reminders/route.ts) |

The route is authenticated by QStash's request signature, not a session — it needs
`QSTASH_CURRENT_SIGNING_KEY` and `QSTASH_NEXT_SIGNING_KEY` in the deployed environment, or
every run returns 403. `BEEM_AFRICA_API_KEY`, `_SECRET_KEY` and `_SENDER_NAME` must also be
set or every send fails.

If the cron ever needs to move, prefer the console's timezone selector over converting to
UTC by hand. `0 8 * * *` in UTC is 11:00 in Tanzania, and the mistake is invisible until
someone notices the SMS arriving three hours late.

To fire a run on demand instead of waiting for the next tick, use the schedule's **Run now**
in the console, or `pnpm cron:reminders` against a local dev server
(see `scripts/trigger-reminders.ts`).

### Things that make a run send nothing

- The **item needs a `reorderThreshold`** ("Remind me when stock is low"). This is a separate
  toggle from "Give out on each check-in" — stock can decrement to 0 and still never be
  considered low if the threshold is null.
- The digest goes to the org **owner** (`member.role = 'owner'`), who must have a valid phone.
- `lastRemindedAt` gives each item a **24h cooldown**, so a second run inside a day is silent
  by design. Restocking clears it.
- The route returns **non-2xx when a delivery fails**, so a broken run shows red in QStash and
  is retried; the DLQ entry's `responseBody` names the exact reason. A green run that sends
  nothing means nothing was due — check the threshold, not the plumbing.

---

## Dashboard Aggregations

### Hardware Dashboard
| Metric | Source |
|--------|--------|
| Monthly Revenue | SUM(sale.total) WHERE date in current month |
| Monthly Expenses | SUM(expense.amount) WHERE date in current month |
| Net Profit | Revenue - Expenses |
| Low Stock Items | COUNT(inventory) WHERE status = "low-stock" OR "out-of-stock" |
| Sales by Category | GROUP BY category, SUM(total) |
| Revenue vs Expenses by Month | Monthly aggregation for charts |

### Lodge Dashboard
| Metric | Source |
|--------|--------|
| Monthly Revenue | SUM(payment.amount) WHERE date in current month |
| Occupancy Rate | COUNT(rooms WHERE status = "occupied") / COUNT(all rooms) x 100 |
| Total Bookings | COUNT(booking) WHERE checkIn in current month |
| Active Guests | COUNT(booking) WHERE status = "checked-in" |
| Weekly Occupancy | Daily occupancy rates for the week |

---

## Feature Roadmap

These features are visible in the UI as "Coming Soon":

1. **Roles & Permissions** (`/roles`) — Custom role definitions with granular permissions
2. **Audit Log** (`/audit`) — Track all user actions across the organization
3. **Two-Factor Authentication** — TOTP-based 2FA for user accounts
4. **Passkeys** — WebAuthn/FIDO2 passwordless authentication
5. **Billing Management** — Subscription/plan management for the platform
6. **Integrations** — QuickBooks, Stripe, Google Calendar, Slack
7. **Import/Export** — CSV/Excel import already partially implemented for suppliers and bookings

---

## Notes for Database Engineer

1. **Multi-tenancy**: Every business table MUST have an `organization_id` FK. All queries MUST be scoped by organization.
2. **ID Generation**: The existing auth tables use text IDs (likely UUIDs or nanoids). New tables should follow the same pattern.
3. **Timestamps**: Follow the existing pattern — `created_at` with `defaultNow()`, `updated_at` with `$onUpdate()`.
4. **Soft Deletes**: Not currently implemented but may be desired for audit purposes.
5. **The `member` table** already exists for org membership. Team member display data comes from joining `member` + `user`.
6. **Invoice items** are currently modeled as an embedded array in TypeScript. In the database, they need a separate `invoice_item` table.
7. **Room `price`** is stored as a string in the UI type but should be numeric in the database.
8. **Expense/Expenditure** share the same structure — a single `expense` table serves both org types.
9. **Supplier `totalPurchased`** should be a computed aggregate, not a stored field (or a materialized/cached value).
10. **Booking `nights` and `amount`** are computed from dates and room price — stored for performance but should be revalidated on updates.
