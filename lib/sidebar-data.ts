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
    // The permission resource that gates this item — shown only when the viewer
    // has `view` on it (owner sees everything).
    resource: string;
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
                { id: "reports", label: "Reports", icon: BarChart3, url: "/reports", resource: "reports" },
                { id: "team", label: "Team", icon: Users, url: "/team", resource: "team" },
                { id: "roles", label: "Roles & Permissions", icon: Shield, url: "/roles", resource: "roles" },
                { id: "audit", label: "Audit Log", icon: ClipboardList, url: "/audit", resource: "audit" },
                { id: "settings", label: "Settings", icon: Settings, url: "/settings", resource: "settings" },
            ],
        },
    ];

    switch (orgType) {
        case "hardware":
            return [
                {
                    title: "Store",
                    items: [
                        { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, url: "/", resource: "reports" },
                        { id: "inventoryTypes", label: "Inventory Types", icon: Tag, url: "/inventory-types", resource: "inventoryTypes" },
                        { id: "inventory", label: "Inventory", icon: Boxes, url: "/inventory", resource: "inventory" },
                        { id: "suppliers", label: "Suppliers", icon: Truck, url: "/suppliers", resource: "suppliers" },
                        { id: "sales", label: "Sales", icon: ShoppingCart, url: "/sales", resource: "sales" },
                        { id: "expenses", label: "Expenses", icon: Receipt, url: "/expenses", resource: "expenses" },
                        { id: "invoices", label: "Invoices", icon: FileText, url: "/invoices", resource: "invoices" },
                    ],
                },
                ...baseNav,
            ];

        case "lodge":
            return [
                {
                    title: "Management",
                    items: [
                        { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, url: "/", resource: "reports" },
                        { id: "items", label: "Items", icon: ShoppingBasket, url: "/items", resource: "items" },
                        { id: "rooms", label: "Rooms", icon: Bed, url: "/rooms", resource: "rooms" },
                        { id: "bookings", label: "Bookings", icon: Calendar, url: "/bookings", resource: "bookings" },
                        { id: "reception", label: "Reception", icon: Clock, url: "/reception", resource: "reception" },
                        { id: "payments", label: "Payments", icon: CreditCard, url: "/payments", resource: "payments" },
                        { id: "expenditures", label: "Expenses", icon: Receipt, url: "/expenditures", resource: "expenses" },
                    ],
                },
                ...baseNav,
            ];

        default:
            return baseNav;
    }
};