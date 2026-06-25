'use server'

import {dashboardStats, profitStats, recentActivities, weeklyOccupancy} from "@/lib/dal/dashboard";
import {apiAuthentication} from "@/lib/server/api-authentication";
import {getMonthBoundaries} from "@/lib/utils";

export const getDashboardData = async (orgType: "lodge" | "hardware") => {
    const {organizationId} = await apiAuthentication()
    const {startOfLastMonth, startOfThisMonth, startOfNextMonth} = getMonthBoundaries()
    try {
        return await dashboardStats(orgType, organizationId, startOfLastMonth, startOfThisMonth, startOfNextMonth)
    } catch (error) {
        console.error("Error fetching dashboard data:", error)
        throw error
    }
}

export const getRevenueExpenseChart = async () => {
    const {organizationId} = await apiAuthentication()
    const now = new Date()
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1) - 3 * 60 * 60 * 1000)
    try {
        return await profitStats(organizationId, start, 12)
    } catch (error) {
        console.error("Error fetching revenue expense chart:", error)
        throw error
    }
}

export const getWeeklyOccupancy = async () => {
    const {organizationId} = await apiAuthentication()

    try {
        return await weeklyOccupancy(organizationId)
    } catch (error) {
        console.error("Error fetching weekly occupancy:", error)
        throw error
    }
}

export const listRecentActivities = async () => {
    const {organizationId, userId} = await apiAuthentication()
    try {
        return await recentActivities(userId, organizationId)
    } catch (error) {
        console.error("Error fetching recent activities:", error)
        throw error
    }
}