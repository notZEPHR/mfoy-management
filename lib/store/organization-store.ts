import {create} from "zustand";
import {persist} from "zustand/middleware";

interface OrgStore {
    activeView: string;
    setActiveView: (view: string) => void;
}

export const useOrgStore = create(
    persist<OrgStore>(
        (set) => ({
            activeView: "dashboard",
            setActiveView: (view: string) => set({activeView: view}),
        }),
        {
            name: "org-store",
        }
    )
)