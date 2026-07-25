import {ReactNode} from "react";
import {render, screen, waitFor} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TanstackProvider from "@/components/providers/tanstack-provider";
import InventoryItemForm from "@/app/(root)/(hardware)/inventory/_components/inventory-item-form";
import {updateInventory} from "@/lib/actions/hardware/inventory/mutations";

jest.mock("sonner", () => ({
    toast: { loading: jest.fn(() => "toast-id"), success: jest.fn(), error: jest.fn(), dismiss: jest.fn() },
}))

jest.mock("@/lib/actions/hardware/inventory/mutations", () => ({
    addInventory: jest.fn(),
    updateInventory: jest.fn(),
}))

// A type with one select attribute (Colour) and one text attribute (Size).
jest.mock("@/lib/actions/hardware/product-types/queries", () => ({
    listProductTypes: jest.fn(async () => [
        {
            id: "type_1",
            name: "Paint",
            category: "finishing",
            attributes: [
                { key: "colour", label: "Colour", kind: "select", options: ["Red", "Blue"] },
                { key: "size", label: "Size", kind: "text" },
            ],
        },
    ]),
}))

jest.mock("@/lib/actions/hardware/suppliers/queries", () => ({
    listSuppliers: jest.fn(async () => [{ id: "sup_1", name: "Acme" }]),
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

// A full, valid edit payload; only the attributes vary per test.
const withAttributes = (attributes: Record<string, string>) => ({
    id: "item_1",
    name: "Wall Paint",
    category: "finishing" as const,
    typeId: "type_1",
    attributes,
    sku: "FINI-WALLP-RED",
    units: 20,
    measurement: "lt" as const,
    buyingPrice: 10_000,
    sellingPrice: 15_000,
    supplierId: "sup_1",
})

const renderEdit = (attributes: Record<string, string>) =>
    render(
        <TanstackProvider>
            <InventoryItemForm mode="edit" defaultValues={withAttributes(attributes)} />
        </TanstackProvider>
    )

describe("InventoryItemForm — editing attributes", () => {
    it("populates the type's attribute fields with the item's saved values", async () => {
        renderEdit({ colour: "Red", size: "5L" })

        // The text attribute shows its stored value once the type's defs load.
        expect(await screen.findByLabelText("Size")).toHaveValue("5L")
        // The select attribute's trigger shows the stored option.
        expect(screen.getByText("Red")).toBeInTheDocument()
    })

    it("shows an error and does not submit when an attribute is left empty", async () => {
        renderEdit({ colour: "Red", size: "" })

        await screen.findByLabelText("Size")
        const save = screen.getByRole("button", { name: /save changes/i })
        await waitFor(() => expect(save).toBeEnabled())
        await userEvent.click(save)

        expect(await screen.findByText(/size is required/i)).toBeInTheDocument()
        expect(updateInventory).not.toHaveBeenCalled()
    })

    it("shows the friendly message, not the raw schema error, when an attribute was never stored", async () => {
        // The stored item has no "size" key at all — the field starts undefined,
        // which must not surface as "expected string, received undefined".
        renderEdit({ colour: "Red" })

        await screen.findByLabelText("Size")
        const save = screen.getByRole("button", { name: /save changes/i })
        await waitFor(() => expect(save).toBeEnabled())
        await userEvent.click(save)

        expect(await screen.findByText(/size is required/i)).toBeInTheDocument()
        expect(screen.queryByText(/expected string/i)).not.toBeInTheDocument()
        expect(updateInventory).not.toHaveBeenCalled()
    })

    it("clears the error and submits once the attribute is filled", async () => {
        (updateInventory as jest.Mock).mockResolvedValue(undefined)
        renderEdit({ colour: "Red", size: "" })

        const size = await screen.findByLabelText("Size")
        const save = screen.getByRole("button", { name: /save changes/i })

        await userEvent.click(save)
        await screen.findByText(/size is required/i)

        await userEvent.type(size, "5L")
        await waitFor(() => expect(screen.queryByText(/size is required/i)).not.toBeInTheDocument())

        await userEvent.click(save)
        await waitFor(() => expect(updateInventory).toHaveBeenCalledTimes(1))
    })
})
