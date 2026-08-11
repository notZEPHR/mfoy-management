import {notifyOverdueInvoices} from "@/lib/dal/hardware/invoices";
import {db} from "@/drizzle";
import {createNotification} from "@/lib/dal/user-notifications";

jest.mock("@/drizzle", () => ({ db: { transaction: jest.fn() } }))
jest.mock("@/lib/dal/user-notifications", () => ({ createNotification: jest.fn() }))

// Drizzle's builders are thenable chains: every method returns the builder, and
// awaiting it runs the statement. This fake mirrors that so the DAL runs unmodified.
const chain = (result: unknown) => {
    const builder: Record<string, unknown> = {}
    for (const method of ["from", "where", "set", "values", "returning", "leftJoin", "orderBy"]) {
        builder[method] = () => builder
    }
    builder.then = (onFulfilled: (v: unknown) => unknown, onRejected?: (e: unknown) => unknown) =>
        Promise.resolve(result).then(onFulfilled, onRejected)
    return builder
}

// The DAL issues selects in order: (1) the `stillUnpaid` correlated subquery — built
// but never awaited, so its result is unused — then (2) the `due` invoices query.
const runWith = (dueRows: unknown[]) => {
    const selects: unknown[][] = [[], dueRows]
    const tx = {
        select: jest.fn(() => chain(selects.shift() ?? [])),
        update: jest.fn(() => chain([])),
        insert: jest.fn(() => chain([])),
    }
    ;(db.transaction as jest.Mock).mockImplementation((cb: (tx: unknown) => unknown) => cb(tx))
    return tx
}

const INV = (n: number, org = "org_1") => ({
    id: `inv_${n}`,
    organizationId: org,
    invoiceNumber: `INV-2026-000${n}`,
    customerName: `Customer ${n}`,
})

beforeEach(() => jest.clearAllMocks())

describe("notifyOverdueInvoices", () => {
    describe("when invoices have gone overdue while unpaid", () => {
        it("notifies each owning org once and returns the count", async () => {
            runWith([INV(1), INV(2, "org_2")])

            const count = await notifyOverdueInvoices(new Date("2026-08-20"))

            expect(count).toBe(2)
            expect(createNotification).toHaveBeenCalledTimes(2)
            expect(createNotification).toHaveBeenCalledWith(
                expect.anything(),
                "org_1",
                expect.objectContaining({ type: "sales", href: "/invoices", message: expect.stringContaining("INV-2026-0001") }),
            )
            expect(createNotification).toHaveBeenCalledWith(
                expect.anything(),
                "org_2",
                expect.objectContaining({ message: expect.stringContaining("overdue") }),
            )
        })

        it("stamps the flagged invoices so a later run cannot re-notify", async () => {
            const tx = runWith([INV(1)])

            await notifyOverdueInvoices()

            expect(tx.update).toHaveBeenCalledTimes(1)
        })
    })

    describe("when nothing qualifies", () => {
        it("notifies nobody, stamps nothing and returns 0", async () => {
            const tx = runWith([])

            const count = await notifyOverdueInvoices()

            expect(count).toBe(0)
            expect(createNotification).not.toHaveBeenCalled()
            expect(tx.update).not.toHaveBeenCalled()
        })
    })
})
