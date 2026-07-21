import {render, screen, waitFor} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {useMutation, useQuery} from "@tanstack/react-query";
import {toast} from "sonner";
// The class itself is not re-exported from next/navigation, only the type guard,
// and that guard is an instanceof check — so a real instance is needed here.
import {UnrecognizedActionError} from "next/dist/client/components/unrecognized-action-error";
import TanstackProvider from "@/components/providers/tanstack-provider";

jest.mock("sonner", () => ({
    toast: {
        loading: jest.fn(() => "toast-id"),
        success: jest.fn(),
        error: jest.fn(),
        dismiss: jest.fn(),
    },
}))

const SKEW_MESSAGE = "The app was updated. Refresh to continue."

/** What Next throws client-side when the server does not know the action id. */
const skewError = () =>
    new UnrecognizedActionError('Server Action "7f2a" was not found on the server.')

const Mutator = ({ mutationFn }: { mutationFn: () => Promise<unknown> }) => {
    const { mutate } = useMutation({ mutationFn })
    return <button onClick={() => mutate()}>run</button>
}

const Fetcher = ({ queryKey, queryFn }: { queryKey: string[]; queryFn: () => Promise<unknown> }) => {
    useQuery({ queryKey, queryFn })
    return null
}

const clickRun = async () => userEvent.click(await screen.findByRole("button", { name: "run" }))

describe("deployment skew handling", () => {
    describe("mutations", () => {
        it("replaces the raw Next error with a message aimed at the user", async () => {
            render(
                <TanstackProvider>
                    <Mutator mutationFn={() => Promise.reject(skewError())} />
                </TanstackProvider>
            )
            await clickRun()

            await waitFor(() => expect(toast.error).toHaveBeenCalledTimes(1))

            const [message] = (toast.error as jest.Mock).mock.calls[0]
            expect(message).toBe(SKEW_MESSAGE)
            expect(message).not.toMatch(/was not found on the server/i)
            expect(message).not.toMatch(/nextjs\.org/i)
        })

        it("offers a refresh action and keeps the toast on screen", async () => {
            render(
                <TanstackProvider>
                    <Mutator mutationFn={() => Promise.reject(skewError())} />
                </TanstackProvider>
            )
            await clickRun()

            await waitFor(() => expect(toast.error).toHaveBeenCalled())

            const [, options] = (toast.error as jest.Mock).mock.calls[0]
            expect(options).toMatchObject({ id: "deployment-skew", duration: Infinity })
            expect(options.action.label).toBe("Refresh")
        })

        // A fixed toast id means sonner updates one toast rather than stacking
        // several when a burst of calls all fail on the same deploy.
        it("collapses simultaneous failures onto a single toast id", async () => {
            render(
                <TanstackProvider>
                    <Mutator mutationFn={() => Promise.reject(skewError())} />
                </TanstackProvider>
            )
            await clickRun()
            await clickRun()

            await waitFor(() => expect(toast.error).toHaveBeenCalledTimes(2))

            const ids = (toast.error as jest.Mock).mock.calls.map(([, options]) => options?.id)
            expect(new Set(ids)).toEqual(new Set(["deployment-skew"]))
        })

        it("leaves ordinary mutation errors reported as before", async () => {
            render(
                <TanstackProvider>
                    <Mutator mutationFn={() => Promise.reject(new Error("Unauthorized"))} />
                </TanstackProvider>
            )
            await clickRun()

            await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Unauthorized"))
        })
    })

    describe("queries", () => {
        // Queries reach the server through Server Functions too (listInventory,
        // and every other read in the app), so they skew identically.
        it("reports the same message for a query", async () => {
            render(
                <TanstackProvider>
                    <Fetcher queryKey={["skew-query"]} queryFn={() => Promise.reject(skewError())} />
                </TanstackProvider>
            )

            await waitFor(() => expect(toast.error).toHaveBeenCalledWith(SKEW_MESSAGE, expect.anything()))
        })

        it("does not retry, since the action id will never be recognised again", async () => {
            const queryFn = jest.fn(() => Promise.reject(skewError()))

            render(
                <TanstackProvider>
                    <Fetcher queryKey={["skew-no-retry"]} queryFn={queryFn} />
                </TanstackProvider>
            )

            await waitFor(() => expect(toast.error).toHaveBeenCalled())
            expect(queryFn).toHaveBeenCalledTimes(1)
        })

        it("still retries an ordinary query failure", async () => {
            const queryFn = jest.fn(() => Promise.reject(new Error("boom")))

            render(
                <TanstackProvider>
                    <Fetcher queryKey={["ordinary-retry"]} queryFn={queryFn} />
                </TanstackProvider>
            )

            // react-query's first retry backoff is a full second, so this has to
            // outwait the 1s waitFor default.
            await waitFor(() => expect(queryFn.mock.calls.length).toBeGreaterThan(1), { timeout: 3000 })
        })
    })
})
