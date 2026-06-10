import SidebarWrapper from "@/app/(root)/_components/sidebar-wrapper";
import {OrgProvider} from "@/lib/context/org-context";

export const dynamic = "force-dynamic";

export default function DashboardLayout(props: LayoutProps<"/">) {
    return (
        <OrgProvider>
            <SidebarWrapper>
                {props.children}
            </SidebarWrapper>
        </OrgProvider>
    );
}
