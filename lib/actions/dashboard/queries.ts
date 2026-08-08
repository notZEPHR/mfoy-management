'use server'

import {dashboardStats, getSalesByCategory, profitStats, recentActivities, weeklyOccupancy} from "@/lib/dal/dashboard";
import {requirePermission} from "@/lib/permissions/resolve";
import {getMonthBoundaries} from "@/lib/utils";
import {SALES_CATEGORY_DATA} from "@/constants/utils";
import {Categories} from "@/types/utils";

export const getDashboardData = async (orgType: "lodge" | "hardware") => {
    const {organizationId} = await requirePermission("reports", "view")

    const {startOfLastMonth, startOfThisMonth, startOfNextMonth} = getMonthBoundaries()
    try {
        return await dashboardStats(orgType, organizationId, startOfLastMonth, startOfThisMonth, startOfNextMonth)
    } catch (error) {
        throw error
    }
}

export const salesByCategory = async () => {
    const {organizationId} = await requirePermission("reports", "view")

    const {startOfThisMonth, startOfNextMonth} = getMonthBoundaries()

    try {
        const rows = await getSalesByCategory(organizationId, startOfThisMonth, startOfNextMonth)

        const totalsByCategory = new Map(rows.map((r) => [r.category, Number(r.total)]))
        const grandTotal = rows.reduce((acc, row) => acc + Number(row.total), 0)

        return (Object.keys(SALES_CATEGORY_DATA) as Categories[])
            .map((category) => {
                const total = totalsByCategory.get(category) ?? 0
                const meta = SALES_CATEGORY_DATA[category]
                return {
                    id: category,
                    name: meta.name,
                    value: grandTotal > 0 ? Math.round((total / grandTotal) * 100) : 0,
                    color: meta.color,
                }
            })
            .sort((a, b) => b.value - a.value)
    } catch (error) {
        throw error
    }
}

export const getRevenueExpenseChart = async (orgType: "lodge" | "hardware") => {
    const {organizationId} = await requirePermission("reports", "view")

    const now = new Date()
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1) - 3 * 60 * 60 * 1000)
    try {
        return await profitStats(orgType, organizationId, start, 12)
    } catch (error) {
        console.error("Error fetching revenue expense chart:", error)
        throw error
    }
}

export const getWeeklyOccupancy = async () => {
    const {organizationId} = await requirePermission("reports", "view")

    try {
        return await weeklyOccupancy(organizationId)
    } catch (error) {
        console.error("Error fetching weekly occupancy:", error)
        throw error
    }
}

export const listRecentActivities = async () => {
    const {organizationId, userId} = await requirePermission("reports", "view")

    try {
        return await recentActivities(userId, organizationId)
    } catch (error) {
        console.error("Error fetching recent activities:", error)
        throw error
    }
}