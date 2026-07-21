"use client";

import React from "react";
import {isServer, MutationCache, QueryCache, QueryClient, QueryClientProvider,} from "@tanstack/react-query";
import {unstable_isUnrecognizedActionError} from "next/navigation";
import {toast} from "sonner";
import {ApiError} from "@/types/api";

// A deploy rotates every Server Function id, so a tab still running the previous
// build can no longer reach the server: the request is rejected before it gets
// anywhere, and nothing it sent is applied. Only a reload re-pairs the two, and
// Next does not do it for us — it just surfaces the error.
const reportedAsDeploymentSkew = (error: unknown): boolean => {
    // `unknown` in, plain boolean out: UnrecognizedActionError adds no members to
    // Error, so letting the type guard narrow an `Error` at the call site would
    // leave the caller's remaining branches typed `never`.
    if (!unstable_isUnrecognizedActionError(error)) return false;

    toast.error("The app was updated. Refresh to continue.", {
        // A fixed id keeps this to one toast when several calls fail at once.
        id: "deployment-skew",
        duration: Infinity,
        action: {
            label: "Refresh",
            onClick: () => window.location.reload(),
        },
    })
    return true;
}

function makeQueryClient() {
    return new QueryClient({
        defaultOptions: {
            queries: {
                // 1. Sensible retry logic: retry 3 times with exponential backoff
                // This helps handle intermittent network issues without overwhelming the server.
                retry: (failureCount, error: any) => {
                    // The id will never be found again; retrying only delays the toast.
                    if (unstable_isUnrecognizedActionError(error)) return false;
                    if (error?.type === "NETWORK_ERROR") {
                        return failureCount < 2;
                    }
                    if (error instanceof ApiError && error.status < 500) return false;
                    return failureCount < 3;
                },
                // 2. staleTime and gcTime (formerly cacheTime)
                // Set staleTime to 1 minute to prevent immediate refetching while navigating
                staleTime: 60 * 1000,
                // Set gcTime to 5 minutes to keep unused data in memory for a while
                gcTime: 5 * 60 * 1000,
                // 3. refetchOnWindowFocus
                // Enable to ensure data is fresh when user returns to the tab
                refetchOnWindowFocus: true,
                // 4. networkMode
                // 'online' means queries will only run when there is a network connection.
                // Queries are paused when offline and resume when back online.
                networkMode: "always",
            },
            mutations: {
                networkMode: "always",
            },
        },
        // 5. Global Error Handling
        queryCache: new QueryCache({
            onError: (error) => {
                // Queries reach the server through Server Functions too, so they
                // hit the deployment mismatch just as mutations do.
                if (reportedAsDeploymentSkew(error)) return;
                // Globally handle errors, e.g., show a toast for unexpected errors
                if (error instanceof ApiError) {
                    if (error.status >= 500) {
                        toast.error(`Server Error: ${error.message}`);
                    }
                } else {
                    toast.error(error.message);
                }
            },
        }),
        mutationCache: new MutationCache({
            onError: (error) => {
                if (reportedAsDeploymentSkew(error)) return;
                if (error.message?.includes("timed out or was not allowed")) {
                    toast.error("Passkey setup was cancelled.")
                } else {
                    toast.error(error.message)
                }
            },
        }),
    });
}

let browserQueryClient: QueryClient | undefined = undefined;

function getQueryClient() {
    if (isServer) {
        // Server: always make a new query client
        return makeQueryClient();
    } else {
        // Browser: make a new query client if we don't already have one
        // This is very important! It ensures we don't re-create the client
        // if React re-renders this component.
        if (!browserQueryClient) browserQueryClient = makeQueryClient();
        return browserQueryClient;
    }
}

interface TanstackProviderProps {
    children: React.ReactNode;
}

const TanstackProvider = ({children}: TanstackProviderProps) => {
    // NOTE: Avoid useState for the QueryClient in Next.js App Router if possible
    // to prevent re-initialization during hydration.
    const queryClient = getQueryClient();

    return (
        <QueryClientProvider client={queryClient}>
            {children}
        </QueryClientProvider>
    );
};

export default TanstackProvider;