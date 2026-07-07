import {create} from "zustand";

interface UIStore {
    isSigningOut: boolean;
    setIsSigningOut: (v: boolean) => void;
}

export const useUIStore = create<UIStore>(
    (set) => ({
        isSigningOut: false,
        setIsSigningOut: (v) => set({isSigningOut: v}),
    })
)