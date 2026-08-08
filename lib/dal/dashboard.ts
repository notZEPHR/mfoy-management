import {db} from "@/drizzle";
import { payment } from "@/drizzle/schema/payment-schema";
import {expense} from "@/drizzle/schema/expense-schema";
import {and, eq, gte, notInArray, sql, desc, isNull, lt } from "drizzle-orm";
import {booking} from "@/drizzle/schema/booking-schema";
import {room} from "@/drizzle/schema/room-schema";
import {buildWeekWindow, computeChange, LOW_STOCK_THRESHOLD} from "@/lib/utils";
import {recentActivity} from "@/drizzle/schema/recent-activity-schema";
import {user} from "@/drizzle/schema/auth-schema";
import {sale} from "@/drizzle/schema/sale-schema";
import {inventoryItem} from "@/drizzle/schema/inventory-item-schema";
import {Change} from "@/types/utils";

export const dashboardStats = async (
    orgType: "lodge" | "hardware",
    organizationId: string,
    startOfLastMonth: Date,
    startOfThisMonth: Date,
    startOfNextMonth: Date,
) => {
    const lastMonth = startOfLastMonth.toISOString()
    const thisMonth = startOfThisMonth.toISOString()
    const nextMonth = startOfNextMonth.toISOString()

    const sumByMonth = (table: typeof payment | typeof expense | typeof sale, dateCol: any, amountCol: any) =>
        db.select({
                thisMonth: sql<number>`COALESCE(SUM(CASE WHEN ${dateCol} >= ${thisMonth} AND ${dateCol} < ${nextMonth} THEN ${amountCol} ELSE 0 END), 0)::float8`,
                lastMonth: sql<number>`COALESCE(SUM(CASE WHEN ${dateCol} >= ${lastMonth} AND ${dateCol} < ${thisMonth} THEN ${amountCol} ELSE 0 END), 0)::float8`,
            })
            .from(table)
            .where(
                and(
                    eq(table.organizationId, organizationId),
                    isNull(table.deletedAt),
                )
            )

    const revenueQuery =
        orgType === "lodge"
            ? sumByMonth(payment, payment.date, payment.amount)
            : sumByMonth(sale, sale.date, sale.total)

    const [moneyResults, bookingResult, lowStockResult] = await Promise.all([
        Promise.all([
            revenueQuery,
            sumByMonth(expense, expense.date, expense.amount),
        ]),
        orgType === "lodge"
            ? db.select({
                    thisMonth: sql<number>`COUNT(CASE WHEN ${booking.createdAt} >= ${thisMonth} AND ${booking.createdAt} < ${nextMonth} THEN 1 END)::int`,
                    lastMonth: sql<number>`COUNT(CASE WHEN ${booking.createdAt} >= ${lastMonth} AND ${booking.createdAt} < ${thisMonth} THEN 1 END)::int`,
                })
                .from(booking)
                .where(eq(booking.organizationId, organizationId))
            : Promise.resolve(null),
        orgType === "hardware"
            ? db.select({ count: sql<number>`COUNT(*)::int` })
                .from(inventoryItem)
                .where(
                    and(
                        eq(inventoryItem.organizationId, organizationId),
                        isNull(inventoryItem.deletedAt),
                        lt(inventoryItem.units, LOW_STOCK_THRESHOLD)
                    )
                )
            : Promise.resolve(null)
    ])

    const [[rev], [exp]] = moneyResults
    const bk = bookingResult?.[0] ?? null

    const revThis = Number(rev?.thisMonth)
    const revLast = Number(rev?.lastMonth)
    const expThis = Number(exp?.thisMonth)
    const expLast = Number(exp?.lastMonth)
    const netThis = revThis - expThis
    const netLast = revLast - expLast

    const lowStock = lowStockResult?.[0]?.count ?? null
    const lowStockChange: Change = { pct: null, direction: "flat" as const, sentiment: "neutral" as const, note: undefined }

    return {
        revenue: {
            value: revThis,
            ...computeChange(revThis, revLast, "higher-is-good"),
        },
        expenses: {
            value: expThis,
            ...computeChange(expThis, expLast, "higher-is-bad"),
        },
        netProfit: {
            value: netThis,
            ...computeChange(netThis, netLast, "higher-is-good"),
        },
        bookings: bk
            ? { value: bk.thisMonth, ...computeChange(bk.thisMonth, bk.lastMonth, "higher-is-good") }
            : null,
        lowStock: { value: lowStock, ...lowStockChange },
    }
}

export const getSalesByCategory = async (
    organizationId: string,
    startOfThisMonth: Date,
    startOfNextMonth: Date,
) => {
    return db
        .select({
            category: inventoryItem.category,
            total: sql<number>`COALESCE(SUM(${sale.total}), 0)::float8`
        })
        .from(sale)
        .innerJoin(inventoryItem, eq(sale.inventoryItemId, inventoryItem.id))
        .where(
            and(
                eq(sale.organizationId, organizationId),
                gte(sale.date, startOfThisMonth),
                lt(sale.date, startOfNextMonth)
            )
        )
        .groupBy(inventoryItem.category)
}

export const profitStats = async (orgType: "lodge" | "hardware", organizationId: string, startDate: Date, months = 12) => {

    const monthKey = (col: any) => sql<string>`to_char(date_trunc('month', ${col}), 'YYYY-MM')`

    const revTable = orgType === "lodge" ? payment : sale
    const revDate = orgType === "lodge" ? payment.date : sale.date
    const revAmount = orgType === "lodge" ? payment.amount : sale.total

    const revenueRows = await db
        .select({
            key: monthKey(payment.date),
            total: sql<number>`COALESCE(SUM(${revAmount}), 0)::float8`,
        })
        .from(revTable)
        .where(and(eq(revTable.organizationId, organizationId), gte(revDate, startDate)))
        .groupBy(monthKey(revDate))

    const expenseRows = await db
        .select({
            key: monthKey(expense.date),
            total: sql<number>`COALESCE(SUM(${expense.amount}), 0)::float8`,
        })
        .from(expense)
        .where(and(eq(expense.organizationId, organizationId), gte(expense.date, startDate)))
        .groupBy(monthKey(expense.date))

    const revMap = new Map(revenueRows.map((r) => [r.key, Number(r.total)]))
    const expMap = new Map(expenseRows.map((e) => [e.key, Number(e.total)]))

    // build a continuous spine of `months` starting at startDate
    const result = []
    for (let i = 0; i < months; i++) {
        const d = new Date(startDate.getFullYear(), startDate.getMonth() + i, 1)
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
        const label = d.toLocaleString("en-GB", { month: "short" }) // "Jan"
        result.push({
            id: String(i + 1),
            month: label,
            revenue: revMap.get(key) ?? 0,
            expenses: expMap.get(key) ?? 0,
        })
    }
    return result
}

export const weeklyOccupancy = async (organizationId: string) => {
    const [ results ] = await db
        .select({ totalRooms: sql<number>`COUNT(*)::int` })
        .from(room)
        .where(eq(room.organizationId, organizationId))

    if (!results) throw new Error("Failed to query total rooms")
    const totalRooms = results.totalRooms

    const days = buildWeekWindow()
    const first = days[0]
    const last = days[6]
    if (!first || !last) throw new Error("Failed to build week window")

    const windowStart = first.date
    const windowEnd = new Date(last.date)
    windowEnd.setUTCDate(windowEnd.getUTCDate() + 1)

    if (!totalRooms) {
        return days.map((d) => ({ day: d.label, rate: 0 }))
    }

    const rows = await db
        .select({
            day: sql<string>`to_char(gs.day, 'YYYY-MM-DD')`,
            occupied: sql<number>`COUNT(DISTINCT ${booking.roomId})::int`,
        })
        .from(
            sql`generate_series(
                ${windowStart.toISOString()}::timestamptz,
                ${last.date.toISOString()}::timestamptz,
                '1 day'::interval
            ) AS gs(day)`
        )
        .leftJoin(
            booking,
            and(
                eq(booking.organizationId, organizationId),
                // Cancelled and no-show bookings never occupied the room.
                notInArray(booking.status, ["cancelled", "no-show"]),
                sql`${booking.checkIn} <= gs.day`,
                sql`${booking.checkOut} > gs.day`,
            ),
        )
        .groupBy(sql`gs.day`)
        .orderBy(sql`gs.day`)

    const occMap = new Map(rows.map((r) => [r.day, Number(r.occupied)]))

    return days.map((d) => {
        const occ = occMap.get(d.key) ?? 0
        return { day: d.label, rate: Math.round((occ / totalRooms) * 100) }
    })
}

export const recentActivities = async (userId: string, organizationId: string, limit = 6) => {
    return db
        .select({
            id: recentActivity.id,
            type: recentActivity.type,
            title: recentActivity.title,
            createdAt: recentActivity.createdAt,
        })
        .from(recentActivity)
        .innerJoin(user, eq(user.id, recentActivity.userId))
        .where(
            and(
                eq(recentActivity.organizationId, organizationId),
                eq(recentActivity.userId, userId)
            )
        )
        .orderBy(desc(recentActivity.createdAt))
        .limit(limit)
}