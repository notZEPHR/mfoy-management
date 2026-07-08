"use client";

import React from "react";
import {isServer, MutationCache, QueryCache, QueryClient, QueryClientProvider,} from "@tanstack/react-query";
import {toast} from "sonner";
import {ApiError} from "@/types/api";

function makeQueryClient() {
    return new QueryClient({
        defaultOptions: {
            queries: {
                // 1. Sensible retry logic: retry 3 times with exponential backoff
                // This helps handle intermittent network issues without overwhelming the server.
                retry: (failureCount, error: any) => {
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