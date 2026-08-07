import {
    BarChart3,
    Bed,
    Boxes,
    Calendar, ClipboardList,
    CreditCard,
    FileText,
    LayoutDashboard,
    Receipt, Settings, Shield,
    ShoppingCart,
    Truck,
    Users,
    Tag,
    ShoppingBasket,
    Clock
} from "lucide-react";
import React from "react";
import {Route} from "next";

export interface NavItem {
    id: string;
    label: string;
    url: Route;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number | null
    ownerOnly?: boolean
}

export interface NavGroup {
    title: string;
    items: NavItem[];
}

export const getSidebarData = (orgType: "hardware" | "lodge"): NavGroup[] => {

    const baseNav: NavGroup[] = [
        {
            title: "WorkSpace",
            items: [
                { id: "reports", label: "Reports", icon: BarChart3, url: "/reports" },
                { id: "team", label: "Team", icon: Users, url: "/team" },
                { id: "roles", label: "Roles & Permissions", icon: Shield, url: "/roles" },
                { id: "audit", label: "Audit Log", icon: ClipboardList, url: "/audit", ownerOnly: true },
                { id: "settings", label: "Settings", icon: Settings, url: "/settings" },
            ],
        },
    ];

    switch (orgType) {
        case "hardware":
            return [
                {
                    title: "Store",
                    items: [
                        { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, url: "/" },
                        { id: "inventoryTypes", label: "Inventory Types", icon: Tag, url: "/inventory-types" },
                        { id: "inventory", label: "Inventory", icon: Boxes, url: "/inventory" },
                        { id: "suppliers", label: "Suppliers", icon: Truck, url: "/suppliers" },
                        { id: "sales", label: "Sales", icon: ShoppingCart, url: "/sales" },
                        { id: "expenses", label: "Expenses", icon: Receipt, url: "/expenses" },
                        { id: "invoices", label: "Invoices", icon: FileText, url: "/invoices" },
                    ],
                },
                ...baseNav,
            ];

        case "lodge":
            return [
                {
                    title: "Management",
                    items: [
                        { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, url: "/" },
                        { id: "items", label: "Items", icon: ShoppingBasket, url: "/items" },
                        { id: "rooms", label: "Rooms", icon: Bed, url: "/rooms" },
                        { id: "bookings", label: "Bookings", icon: Calendar, url: "/bookings" },
                        { id: "reception", label: "Reception", icon: Clock, url: "/reception" },
                        { id: "payments", label: "Payments", icon: CreditCard, url: "/payments" },
                        { id: "expenditures", label: "Expenses", icon: Receipt, url: "/expenditures" },
                    ],
                },
                ...baseNav,
            ];

        default:
            return baseNav;
    }
};