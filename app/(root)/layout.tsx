import SidebarWrapper from "@/app/(root)/_components/sidebar-wrapper";
import {OrgProvider} from "@/lib/context/org-context";
import {dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import {IdleProvider} from "@/components/providers/idle-provider";

export const dynamic = "force-dynamic";

export default async function DashboardLayout(props: LayoutProps<"/">) {
    const queryClient = new QueryClient()

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <OrgProvider>
                <IdleProvider>
                    <SidebarWrapper>
                        {props.children}
                    </SidebarWrapper>
                </IdleProvider>
            </OrgProvider>
        </HydrationBoundary>
    );
}
