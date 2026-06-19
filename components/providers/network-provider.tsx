"use client";

import {createContext, ReactNode, useContext} from "react";
import {useOnlineStatus} from "@/hooks/use-online-status";

interface NetworkContextType {
    isOnline: boolean;
}

const NetworkContext = createContext<NetworkContextType | undefined>(undefined);

export function NetworkProvider({children}: { children: ReactNode }) {
    const isOnline = useOnlineStatus();

    return (
        <NetworkContext.Provider value={{isOnline}}>
            {children}
        </NetworkContext.Provider>
    );
}

export function useNetwork() {
    const context = useContext(NetworkContext);
    if (context === undefined) {
        throw new Error("useNetwork must be used within a NetworkProvider");
    }
    return context;
}