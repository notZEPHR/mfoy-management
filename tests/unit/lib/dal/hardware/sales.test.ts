import {addSalesAction, updateSalesAction} from "@/lib/dal/hardware/sales";
import {db} from "@/drizzle";
import {createNotification} from "@/lib/dal/user-notifications";
import {getStockStatus} from "@/lib/utils";

jest.mock("@/drizzle", () => ({ db: { transaction: jest.fn() } }))
jest.mock("@/lib/dal/user-notifications", () => ({ createNotification: jest.fn() }))

// Drizzle's query builders are thenable chains: every method returns the builder
// and awaiting it runs the statement. This fake mirrors that shape so the DAL
// code under test runs unmodified.
const chain = (result: unknown) => {
    const builder: Record<string, unknown> = {}
    for (const method of ["from", "where", "set", "values", "returning", "leftJoin", "orderBy"]) {
        builder[method] = () => builder
    }
    builder.then = (onFulfilled: (v: unknown) => unknown, onRejected?: (e: unknown) => unknown) =>
        Promise.resolve(result).then(onFulfilled, onRejected)
    return builder
}

/** Rows each successive select/update resolves to, in the order the DAL issues them. */
type TxRows = { select?: unknown[][]; update?: unknown[][] }

/** Wires db.transaction to run its callback against a fake tx, and hands it back for assertions. */
const runWith = ({ select = [], update = [] }: TxRows) => {
    const selects = [...select]
    const updates = [...update]
    const tx = {
        select: jest.fn(() => chain(selects.shift() ?? [])),
        update: jest.fn(() => chain(updates.shift() ?? [])),
        insert: jest.fn(() => chain([])),
    }
    ;(db.transaction as jest.Mock).mockImplementation((cb: (tx: unknown) => unknown) => cb(tx))
    return tx
}

const ORG = "org_1"
const USER = "user_1"
const USER_NAME = "Amina"
const ITEM = "item_1"

/** What the guarded deduct returns when it matched a row. */
const DEDUCTED = [{ price: 10_000, name: "Cement" }]

describe("addSalesAction", () => {
    const addSale = (overrides: Partial<Parameters<typeof addSalesAction>[0]> = {}) =>
        addSalesAction(
            {
                inventoryItemId: ITEM,
                quantity: 5,
                measurement: "kg",
                total: 50_000,
                date: new Date("2026-07-21"),
                status: "completed",
                ...overrides,
            },
            ORG,
            USER,
            USER_NAME
        )

    describe("when stock cannot cover the sale", () => {
        // The deduct is guarded by `units >= quantity`, so short stock makes it
        // match nothing; the follow-up select reports what is actually left.
        const shortStock = { update: [[]], select: [[{ units: 3, name: "Cement" }]] }

        it("resolves with the reason and the units actually available", async () => {
            runWith(shortStock)

            await expect(addSale({ quantity: 5 })).resolves.toEqual({
                ok: false,
                reason: "insufficient-stock",
                productName: "Cement",
                available: 3,
            })
        })

        it("does not reject", async () => {
            runWith(shortStock)

            await expect(addSale({ quantity: 5 })).resolves.toBeDefined()
        })

        it("records no sale, activity or notification", async () => {
            const tx = runWith(shortStock)

            await addSale({ quantity: 5 })

            expect(tx.insert).not.toHaveBeenCalled()
            expect(createNotification).not.toHaveBeenCalled()
        })

        it("reports zero available for a product that is fully out of stock", async () => {
            runWith({ update: [[]], select: [[{ units: 0, name: "Cement" }]] })

            await expect(addSale({ quantity: 1 })).resolves.toEqual({
                ok: false,
                reason: "insufficient-stock",
                productName: "Cement",
                available: 0,
            })
        })

        // A concurrent sale draining the stock is now indistinguishable from
        // ordinary short stock — both are one guarded UPDATE that matched nothing.
        it("reports short stock rather than a generic failure when a concurrent sale wins", async () => {
            runWith({ update: [[]], select: [[{ units: 1, name: "Cement" }]] })

            await expect(addSale({ quantity: 5 })).resolves.toMatchObject({
                reason: "insufficient-stock",
                available: 1,
            })
        })
    })

    describe("when the product is missing", () => {
        it("distinguishes a missing product from short stock", async () => {
            runWith({ update: [[]], select: [[]] })

            await expect(addSale()).resolves.toEqual({ ok: false, reason: "product-not-found" })
        })

        it("still rejects when no product was chosen at all", async () => {
            runWith({})

            await expect(addSale({ inventoryItemId: null })).rejects.toThrow("Inventory item is required")
        })
    })

    describe("when stock is low but still sufficient", () => {
        // 4 units is "low-stock" by the dashboard's own threshold, yet the sale
        // is allowed through with no warning of any kind.
        const LOW_BUT_ENOUGH = 4

        it("is classified as low stock by the shared helper", () => {
            expect(getStockStatus(LOW_BUT_ENOUGH)).toBe("low-stock")
        })

        it("records the sale without surfacing any low-stock signal", async () => {
            const tx = runWith({ update: [DEDUCTED] })

            await expect(addSale({ quantity: 2 })).resolves.toEqual({ ok: true })

            expect(tx.update).toHaveBeenCalledTimes(1)
            // sale row + recent activity
            expect(tx.insert).toHaveBeenCalledTimes(2)
            expect(createNotification).toHaveBeenCalledTimes(1)
        })

        it("takes a single round trip on the happy path", async () => {
            const tx = runWith({ update: [DEDUCTED] })

            await addSale({ quantity: 2 })

            // No pre-check select: the guarded UPDATE is the only stock read.
            expect(tx.select).not.toHaveBeenCalled()
        })

        it("allows a sale that consumes the last remaining units", async () => {
            runWith({ update: [DEDUCTED] })

            await expect(addSale({ quantity: 5 })).resolves.toEqual({ ok: true })
        })
    })

    // A non-positive quantity cannot come from the form (Zod enforces min 1), so
    // reaching the DAL with one is a bug or a direct call, not a user outcome —
    // it throws rather than returning a SaleResult, matching updateSalesAction.
    describe("quantity guard", () => {
        it.each([
            ["a negative quantity", -5],
            ["zero", 0],
            ["NaN", NaN],
        ])("rejects %s", async (_label, quantity) => {
            runWith({ update: [DEDUCTED] })

            await expect(addSale({ quantity })).rejects.toThrow("Quantity must be greater than zero")
        })

        // The real hazard: `units >= -5` is true, so the UPDATE would have run
        // `units - (-5)` and inflated stock while recording a sale.
        it("touches nothing when the quantity is negative", async () => {
            const tx = runWith({ update: [DEDUCTED] })

            await expect(addSale({ quantity: -5 })).rejects.toThrow()

            expect(tx.update).not.toHaveBeenCalled()
            expect(tx.insert).not.toHaveBeenCalled()
            expect(createNotification).not.toHaveBeenCalled()
        })
    })
})

describe("updateSalesAction", () => {
    const existingSale = [{ inventoryItemId: ITEM, quantity: 2 }]

    const updateSale = (overrides: Partial<Parameters<typeof updateSalesAction>[2]> = {}) =>
        updateSalesAction(
            "sale_1",
            ORG,
            {
                inventoryItemId: ITEM,
                quantity: 5,
                measurement: "kg",
                total: 50_000,
                date: new Date("2026-07-21"),
                status: "completed",
                ...overrides,
            },
            USER,
            USER_NAME
        )

    it("resolves with the reason when the new quantity exceeds stock", async () => {
        // 1 unit on the shelf, plus the 2 this sale already claimed = 3 available.
        runWith({ select: [existingSale, [{ units: 1, name: "Cement" }]] })

        await expect(updateSale({ quantity: 5 })).resolves.toEqual({
            ok: false,
            reason: "insufficient-stock",
            productName: "Cement",
            available: 3,
        })
    })

    // The decision moved ahead of the stock restore, so a rejected edit cannot
    // commit the restore on its own and inflate inventory.
    it("writes nothing when the edit is rejected", async () => {
        const tx = runWith({ select: [existingSale, [{ units: 1, name: "Cement" }]] })

        await updateSale({ quantity: 5 })

        expect(tx.update).not.toHaveBeenCalled()
        expect(tx.insert).not.toHaveBeenCalled()
    })

    it("counts the sale's own quantity as available when editing the same product", async () => {
        runWith({
            select: [existingSale, [{ units: 1, name: "Cement" }]],
            update: [[], DEDUCTED, []],
        })

        // 1 on the shelf + 2 released by this sale covers a quantity of 3.
        await expect(updateSale({ quantity: 3 })).resolves.toEqual({ ok: true })
    })

    it("does not credit the old quantity when switching to a different product", async () => {
        runWith({ select: [existingSale, [{ units: 1, name: "Sand" }]] })

        await expect(updateSale({ inventoryItemId: "item_2", quantity: 3 })).resolves.toEqual({
            ok: false,
            reason: "insufficient-stock",
            productName: "Sand",
            available: 1,
        })
    })

    it("resolves with product-not-found when the target product is gone", async () => {
        runWith({ select: [existingSale, []] })

        await expect(updateSale()).resolves.toEqual({ ok: false, reason: "product-not-found" })
    })

    it("still rejects a non-positive quantity", async () => {
        runWith({})

        await expect(updateSale({ quantity: 0 })).rejects.toThrow("Quantity must be greater than zero")
    })
})
