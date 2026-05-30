import SidebarWrapper from "@/app/(root)/_components/sidebar-wrapper";

export const dynamic = "force-dynamic";

export default function DashboardLayout(props: LayoutProps<"/">) {
    return (
        <div>
            <SidebarWrapper>
                {props.children}
            </SidebarWrapper>
        </div>
    );
}
