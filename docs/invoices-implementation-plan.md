# Invoices — Implementation Plan

Scope: **hardware** organizations only. Invoices are accounts-receivable documents
generated from sales.

## Key decisions (locked)
- **Source of truth for payment status = the sale's `completed` / `pending`.** The
  invoice never stores a payment status. "Overdue" is **derived** at read time:
  `pending && dueDate < today`. Marking an invoice paid flips its linked sales
  `pending → completed`.
- **Generation = the batch-sale flow.** A "Batch sale (one customer)" toggle on the
  sales form lets the user enter multiple products + a customer in one go; the sales
  are recorded normally AND an invoice is generated. The **invoice is the grouping**
  (sales link via `sale.invoiceId`). Single sales get an optional "Create an invoice"
  checkbox. Reuses the `importSales` multi-line/stock engine.
- **Invoiced sales are locked** from edit/delete (void the invoice to change them).
- **Bill-to** = free text: `customerName`, `customerPhone`, optional `customerTin`.
- **Seller identity + payment methods** come from **Settings**, snapshotted onto each
  invoice at creation (not editable per invoice). Only **notes** + **due date** are
  per-invoice.
- **Payment methods** = a managed list (bank + mobile money), default-on, selectable
  per invoice, snapshotted as JSON on the invoice.
- **PDF** = existing `react-to-print`. Server-side PDF (for emailing) is a future add.
- **Numbering**: `INV-{year}-{0001}`, per org, generated atomically.
- Design signed off: navy brand, no SKU, bill-to with optional TIN, "Pay to any of"
  methods footer, VAT 18%, TZS.

## Storage
- **New `invoice_settings`** (1 row/org): businessName (falls back to org name),
  businessAddress, businessTin, businessEmail, defaultTaxRate (18), defaultNotes,
  invoicePrefix, nextNumber (counter).
- **New `payment_method`** (list/org): type (bank|mobile), label, accountName, number,
  showByDefault, sortOrder, deletedAt.
- **`invoice`** (existing): add `customerName` / `customerPhone` / `customerTin`, add
  `paymentMethods` (jsonb snapshot). Old `businessBankName`/`businessBankAccount` left
  vestigial (superseded by the snapshot; dropped in a later cleanup migration).
- `invoice_item` unchanged (sku kept, not printed).

## Phases (dependency order)
0. **Schema & migration** — the two new tables + invoice columns + types + migration.
1. **Settings: business & payment details** (prerequisite) — DAL + owner/admin actions
   (`settings.edit`) + a Settings section (business form + payment-methods manager).
2. **Numbering** — transactional `nextNumber` counter, row-locked, in the create txn.
3. **Creation via batch-sale flow** — `createBatchSale` DAL (reuse importSales), the
   sales-form batch toggle + single-sale "create invoice" checkbox.
4. **Invoice list & detail page** — DAL/actions (`invoices.view`) with **derived status**;
   rewire `InvoicesWrapper` off mock data; detail/preview + download.
5. **Mark paid & void** — record-payment flips linked sales (`invoices.edit`); void
   soft-deletes the invoice and unlinks its sales (`invoices.delete`).
6. **Lock invoiced sales** — reject edit/delete when `sale.invoiceId` set; lock indicator
   in the UI.
7. **Template rebrand + PDF** — update `InvoiceTemplate.tsx` to the approved navy design,
   wired to the snapshot shape.
8. **Permissions, page, audit, verify** — `requirePermission` + `<Can>`; replace the
   `ComingSoon` page; new `invoiceCreated`/`invoicePaid`/`invoiceVoided` activity types +
   an "Invoices" audit category; build + tests.

## Open micro-decisions
1. Document label: "Paid/Unpaid/Overdue" vs mirror "Completed/Pending" (cosmetic only).
2. Void frees (unlinks) its sales — confirmed approach.
3. `defaultTaxRate` settable to 0 (non-VAT) vs fixed 18%.
