import {ReactNode} from "react";
import {render, screen, waitFor} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {toast} from "sonner";
import TanstackProvider from "@/components/providers/tanstack-provider";
import SalesForm, {SalesValues} from "@/app/(root)/(hardware)/sales/_components/sales-form";
import {addSale} from "@/lib/actions/hardware/sales/mutations";
import {SaleResult} from "@/types/utils";

jest.mock("sonner", () => ({
    toast: {
        loading: jest.fn(() => "toast-id"),
        success: jest.fn(),
        error: jest.fn(),
        warning: jest.fn(),
        info: jest.fn(),
        message: jest.fn(),
        dismiss: jest.fn(),
    },
}))

jest.mock("@/lib/actions/hardware/sales/mutations", () => ({
    addSale: jest.fn(),
    updateSale: jest.fn(),
}))

jest.mock("@/lib/actions/hardware/inventory/queries", () => ({
    listInventory: jest.fn(async () => [
        { id: "item_1", name: "Cement", sellingPrice: 10_000, measurement: "kg" },
    ]),
}))

jest.mock("@/components/providers/network-provider", () => ({
    useNetwork: () => ({ isOnline: true }),
}))

jest.mock("@/lib/context/org-context", () => ({
    useOrg: () => ({ activeOrganization: { id: "org_1" }, role: "owner" }),
}))

jest.mock("@/app/(root)/_components/lazy-motion", () => ({
    AnimatePresence: ({ children }: { children: ReactNode }) => <>{children}</>,
    MotionDiv: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}))

jest.mock("@/app/(root)/_components/success-animation", () => ({
    __esModule: true,
    default: () => <div data-testid="success-animation" />,
}))

const shortStock: SaleResult = {
    ok: false,
    reason: "insufficient-stock",
    productName: "Cement",
    available: 3,
}

const validSale: SalesValues = {
    product: "item_1",
    quantity: 5,
    measurement: "kg",
    total: 50_000,
    date: "2026-07-21",
    status: "completed",
}

// The real provider is used on purpose: its mutationCache.onError is what used
// to surface these failures, and these tests assert it no longer has to.
const renderForm = () =>
    render(
        <TanstackProvider>
            <SalesForm mode="add" defaultValues={validSale} />
        </TanstackProvider>
    )

const submit = async () => {
    const button = await screen.findByRole("button", { name: /add sale/i })
    await waitFor(() => expect(button).toBeEnabled())
    await userEvent.click(button)
}

describe("logging a sale when stock cannot cover it", () => {
    it("names the product and the units left", async () => {
        (addSale as jest.Mock).mockResolvedValue(shortStock)

        renderForm()
        await submit()

        await waitFor(() =>
            expect(toast.error).toHaveBeenCalledWith("Not enough stock for Cement. Only 3 left.")
        )
        expect(toast.dismiss).toHaveBeenCalledWith("toast-id")
        expect(toast.success).not.toHaveBeenCalled()
    })

    // The message is built on the client from a plain data result, so it is not
    // a thrown Error crossing the Server Function boundary and cannot be
    // redacted by React in a production build.
    it("shows the same message regardless of build, with no React boilerplate", async () => {
        (addSale as jest.Mock).mockResolvedValue(shortStock)

        renderForm()
        await submit()

        await waitFor(() => expect(toast.error).toHaveBeenCalledTimes(1))

        const [shown] = (toast.error as jest.Mock).mock.calls[0]
        expect(shown).not.toMatch(/omitted in production builds/i)
        expect(shown).not.toMatch(/server components render/i)
    })

    it("marks the quantity field so the error is visible inline too", async () => {
        (addSale as jest.Mock).mockResolvedValue(shortStock)

        renderForm()
        await submit()

        expect(await screen.findByText("Not enough stock for Cement. Only 3 left.")).toBeInTheDocument()
        expect(screen.getByLabelText(/product quantity/i)).toHaveAttribute("aria-invalid", "true")
    })

    it("keeps the form open and never reports success", async () => {
        (addSale as jest.Mock).mockResolvedValue(shortStock)

        renderForm()
        await submit()

        await waitFor(() => expect(toast.error).toHaveBeenCalled())

        expect(screen.queryByTestId("success-animation")).not.toBeInTheDocument()
        expect(screen.getByRole("button", { name: /add sale/i })).toBeInTheDocument()
    })

    it("says the product is out of stock when nothing is left", async () => {
        (addSale as jest.Mock).mockResolvedValue({ ...shortStock, available: 0 })

        renderForm()
        await submit()

        await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Cement is out of stock."))
    })

    it("reports a deleted product separately", async () => {
        (addSale as jest.Mock).mockResolvedValue({ ok: false, reason: "product-not-found" })

        renderForm()
        await submit()

        await waitFor(() =>
            expect(toast.error).toHaveBeenCalledWith("That product is no longer available.")
        )
        // Nothing is wrong with the quantity the user typed, so it is left alone.
        expect(screen.getByLabelText(/product quantity/i)).not.toHaveAttribute("aria-invalid", "true")
    })

    it("shows the success state when stock is low but still sufficient", async () => {
        (addSale as jest.Mock).mockResolvedValue({ ok: true })

        renderForm()
        await submit()

        expect(await screen.findByTestId("success-animation")).toBeInTheDocument()
        expect(toast.success).toHaveBeenCalledWith("Sale added successfully")
        // No low-stock warning of any kind on a sale that empties the shelf.
        expect(toast.warning).not.toHaveBeenCalled()
        expect(toast.error).not.toHaveBeenCalled()
    })

    // Unexpected throws still exist and must keep reaching the global handler.
    it("still falls back to the global error handler when the action throws", async () => {
        (addSale as jest.Mock).mockRejectedValue(new Error("Unauthorized"))

        renderForm()
        await submit()

        await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Unauthorized"))
        expect(screen.queryByTestId("success-animation")).not.toBeInTheDocument()
    })
})
