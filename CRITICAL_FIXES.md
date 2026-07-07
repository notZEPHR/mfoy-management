# Critical Fixes — Code Analysis

> Analysis of the `babanse_management` (Archispace Management) codebase — Next.js 16 + better-auth + Drizzle + TanStack Query.
> **No code has been changed.** This document only proposes fixes. Each item references `file:line` and describes the problem, impact, and suggested fix.

Severity legend: 🔴 Critical · 🟠 High · 🟡 Medium · ⚪ Low / Cleanup

---

## 🔴 Critical

### 1. Sales `total` is trusted from the client (financial-integrity bug)

**Where:** `lib/actions/hardware/sales/mutations.ts:13` and `:29`
```ts
const {date, product: inventoryItemId, total, ...rest} = data
const payload = {date: new Date(date), inventoryItemId, total: total ?? 0, ...rest }
```

**Problem:** The server action fetches the real `unitPrice` server-side (`lib/dal/hardware/sales.ts:42,48`) but takes the monetary `total` straight from the client-submitted form and writes it to the DB. The `total` field in `sales-form.tsx` is `readOnly` in the UI, but a server action is a public HTTP endpoint — a crafted request can send any `total` (e.g. `quantity: 100`, `total: 1`).

**Impact:** Corrupted revenue, profit charts, and reports; the recorded sale total will not match `unitPrice × quantity`. This is the most serious issue found.

**Fix:** Compute the total on the server inside `addSalesAction` / `updateSalesAction` using the server-fetched selling price: `total = productRow.price * data.quantity`. Never persist the client-supplied `total`. Validate `quantity > 0` there too.

---

### 2. No server-side role / permission enforcement on any mutation

**Where:** every action under `lib/actions/**/mutations.ts`. They all gate only on `apiAuthentication()` (`lib/server/api-authentication.ts`), which checks *authenticated + has an active organization* — nothing else.

**Problem:** The app ships an RBAC surface (better-auth `admin()` plugin, a `/roles` and `/team` UI, `authClient.useActiveMemberRole()`, and `org-context.tsx:25-26` exposing `role`), but the `role` is only used to shape the client UI. No server action checks it. Any authenticated member of an org — regardless of role — can add/update/**delete** inventory, edit/delete sales, cancel bookings, rename the organization (`lib/actions/organization/mutations.ts:20`), cancel invitations, etc.

**Impact:** Privilege escalation. A lowest-privilege staff member can perform destructive/admin operations by calling the server actions directly (hiding a button in the UI is not access control).

**Fix:** Enforce permissions server-side in the actions (e.g. better-auth `auth.api.hasPermission(...)` / role checks) before delegating to the DAL. Centralize it — e.g. extend `apiAuthentication()` to optionally require a role/permission, and call that from each mutation.

---

## 🟠 High

### 3. `staleTime` bitwise-AND typo silently disables caching

**Where:** `app/(root)/(hardware)/sales/_components/sales-form.tsx:55` and `app/(root)/(hardware)/inventory/_components/Inventory-wrapper.tsx:62`
```ts
staleTime: 7 * 60 * 60 & 1000,   // '&' should be '*'
```

**Problem:** `&` is bitwise-AND, not multiply. `7*60*60 = 25200`; `25200 & 1000 = 800`. So `staleTime` is **800 ms**, not 7 hours. Every other query in the codebase correctly uses `* 1000` (see `staleTime` usages elsewhere).

**Impact:** Inventory list is treated as stale almost immediately → constant refetching, extra server-action load, and it interacts with issue #1 (the price used to compute the displayed total is re-fetched far more than intended).

**Fix:** Change `& 1000` → `* 1000` in both files.

---

### 4. Avatar upload has no size limit (memory-exhaustion risk)

**Where:** `lib/actions/users/mutations.ts:11` (`uploadUserImage`)
```ts
const buffer = Buffer.from(await file.arrayBuffer())
```

**Problem:** The entire uploaded file is read into memory with no maximum-size check. Content type is validated only via `file.type` (client-supplied MIME, spoofable).

**Impact:** A large or many concurrent uploads can exhaust server memory (DoS). Spoofed MIME can store non-image content.

**Fix:** Reject files above a sane cap (e.g. 2–5 MB) before buffering; validate real image magic bytes, not just `file.type`. Apply the same to any other upload paths (e.g. staff images).

---

## 🟡 Medium

### 5. `updateBookingAction` does not sync room status

**Where:** `lib/dal/lodge/bookings.ts:137`

**Problem:** Dedicated `checkInAction` / `checkOutAction` / `cancelBookingAction` update the room's `status` (occupied/available), but the generic `updateBookingAction` writes the booking row via `.set(data)` without touching the room. Editing a booking's `status` through the update path leaves the room state desynced (e.g. booking becomes `checked-out` but room stays `occupied`).

**Fix:** In `updateBookingAction`, detect a status transition and update the linked room accordingly, or route status changes exclusively through the dedicated actions.

---

### 6. `afterAcceptInvitation` throws a malformed error on email failure

**Where:** `lib/auth/auth.ts:167-171`
```ts
try { await sendWelcomeEmail({ user }) }
catch (error: any) { throw new Error("Welcome email failed:", error) }
```

**Problem:** Two issues. (a) `new Error(message, options)` expects `{ cause: error }` as the second arg — passing the error object directly is ignored, so the detail is lost. (b) Throwing here happens **after** the membership/staff transaction has already committed, so a transient email failure surfaces to the user as a failed invitation acceptance even though they were actually added.

**Fix:** Log the failure (with `{ cause: error }` if re-wrapping) instead of throwing; the welcome email is non-critical and should not fail the accept flow.

---

### 7. `getUnreadCount` counts rows in app memory

**Where:** `lib/dal/user-notifications.ts:93-106`
```ts
const rows = await db.select({ count: userNotification.id })... 
return rows.length
```

**Problem:** Selects every unread row and returns `.length` instead of aggregating in SQL.

**Impact:** Grows linearly with unread notifications; needless data transfer for a badge count.

**Fix:** Use `count()` (`drizzle-orm`) and return the scalar.

---

### 8. Arcjet `checkArcJet` calls `request.json()` unconditionally

**Where:** `app/api/auth/[...all]/route.ts:51`
```ts
const body = (await request.json()) as unknown
```

**Problem:** Every POST to the auth handler is routed through `checkArcJet`, which unconditionally parses JSON. Body-less POSTs (e.g. sign-out) will throw a `SyntaxError` on `.json()`, which is unhandled.

**Impact:** Potential 500s on legitimate body-less auth POSTs.

**Fix:** Wrap the parse in try/catch (default `body` to `{}` / `null`) so non-JSON or empty bodies don't crash the rate-limit path.

---

### 9. Booking/payment `amount` is also client-supplied

**Where:** `lib/dal/lodge/bookings.ts:16` (`createBookingAction`) — `amount`, and the derived `payment.amount`.

**Problem:** Same class as #1 but lower severity: the booking `amount` comes from the client and is not validated against `roomPrice × nights`. Since booking totals are frequently adjusted manually, this may be intentional — but there is currently zero server-side sanity check.

**Fix:** At minimum validate `amount >= 0`; ideally cross-check against room price × nights (allowing an explicit discount field rather than a free-form total).

---

## ⚪ Low / Cleanup

### 10. 25 no-op `try { ... } catch (error) { throw error }` blocks

**Where:** 15 action files (e.g. `lib/actions/hardware/inventory/mutations.ts`, `.../sales/mutations.ts`, `.../organization/mutations.ts`, etc.).

**Problem:** These catch-and-rethrow blocks add nothing — no logging, no wrapping, no cleanup. They're pure noise and obscure the real control flow.

**Fix:** Remove the redundant `try/catch`; let errors propagate. Only keep a catch where it actually transforms the error (e.g. the `23505` unique-violation mapping in `inventory/mutations.ts:41`).

---

### 11. Hand-maintained route lists in `proxy.ts`

**Where:** `proxy.ts:4-11` (`authRoutes`, `protectedRoutes`).

**Problem:** Protected/auth paths are duplicated string arrays that must be updated by hand whenever a route is added; easy to forget and leave a new page unprotected.

**Fix:** Document the requirement clearly, or derive protection from route groups/config so new routes are protected by default.

---

### 12. Very short session lifetime

**Where:** `lib/auth/auth.ts:41-48` — `expiresIn: 60 * 60` (1 hour), `updateAge: 5 * 60`.

**Note:** Likely intentional, but a 1-hour absolute session is aggressive and may cause frequent re-logins. Flagging for confirmation, not as a defect.

---

## Suggested fix order

1. **#1** (sales total) and **#2** (permission enforcement) — data integrity & access control.
2. **#3** (staleTime typo) and **#4** (upload size) — quick, high-value.
3. **#5–#9** — correctness/robustness.
4. **#10–#12** — cleanup / confirmation.

*Nothing in the codebase was modified to produce this report. Awaiting your go-ahead before making any changes.*
