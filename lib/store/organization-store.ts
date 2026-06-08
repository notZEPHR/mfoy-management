// import {create} from "zustand";
// import {persist} from "zustand/middleware";
//
// interface OrgStore {
//     organizationsCount: number;
//     setOrganizationsCount: (count: number) => void;
//     activeOrganization: string | null;
//     setActiveOrganization: (org: string | null) => void;
//     activeView: string;
//     setActiveView: (view: string) => void;
//     isLoading: boolean;
//     setLoading: (loading: boolean) => void;
// }
//
// // interface PersistedOrgStore {
// //     organizationsCount: number;
// //     activeOrganization: Organization;
// // }
//
// export const useOrgStore = create(
//     // persist<OrgStore, [], [], PersistedOrgStore>(
//     persist<OrgStore>(
//         (set) => ({
//             organizationsCount: 0,
//             setOrganizationsCount: (count) => set({organizationsCount: count}),
//
//             activeOrganization: null,
//             setActiveOrganization: (org) => set({activeOrganization: org}),
//
//             activeView: "dashboard",
//             setActiveView: (view: string) => set({activeView: view}),
//
//             isLoading: false,
//             setLoading: (loading) => set({isLoading: loading})
//         }),
//         {
//             name: "org-store",
//             // partialize: (state) => ({
//             //     organizationsCount: state.organizationsCount,
//             //     activeOrganization: state.activeOrganization,
//             // }),
//         }
//     )
// )

import {create} from "zustand";
import {persist} from "zustand/middleware";
import {Organization} from "@/types/utils";
import {ORGANIZATIONS} from "@/constants/utils";

interface OrgStore {
    organizationsCount: number;
    setOrganizationsCount: (count: number) => void;
    activeOrganization: Organization;
    setActiveOrganization: (org: Organization) => void;
    activeView: string;
    setActiveView: (view: string) => void;
    isLoading: boolean;
    setLoading: (loading: boolean) => void;
}

// interface PersistedOrgStore {
//     organizationsCount: number;
//     activeOrganization: Organization;
// }

export const useOrgStore = create(
    // persist<OrgStore, [], [], PersistedOrgStore>(
    persist<OrgStore>(
        (set) => ({
            organizationsCount: 0,
            setOrganizationsCount: (count) => set({organizationsCount: count}),

            activeOrganization: ORGANIZATIONS[0]!,
            setActiveOrganization: (org) => set({activeOrganization: org}),

            activeView: "dashboard",
            setActiveView: (view: string) => set({activeView: view}),

            isLoading: false,
            setLoading: (loading) => set({isLoading: loading})
        }),
        {
            name: "org-store",
            // partialize: (state) => ({
            //     organizationsCount: state.organizationsCount,
            //     activeOrganization: state.activeOrganization,
            // }),
        }
    )
)