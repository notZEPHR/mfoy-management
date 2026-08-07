import {db} from "@/drizzle";
import {recentActivity} from "@/drizzle/schema/recent-activity-schema";
import {user} from "@/drizzle/schema/auth-schema";
import {and, desc, eq, gte, ilike, inArray, lt, sql} from "drizzle-orm";

export type AuditFilters = {
    search?: string
    userId?: string
    types?: string[]
    from?: Date
    to?: Date
    limit: number
    offset: number
}

export type AuditEntry = Awaited<ReturnType<typeof getAuditLog>>["rows"][number]

/**
 * The org-wide audit trail: every recorded action by every member, newest
 * first, narrowed by the given filters and paged. Unlike the dashboard feed
 * this spans all users and the whole history, not the current user or month.
 */
export const getAuditLog = async (organizationId: string, filters: AuditFilters) => {
    const conditions = [eq(recentActivity.organizationId, organizationId)]

    if (filters.search) conditions.push(ilike(recentActivity.title, `%${filters.search}%`))
    if (filters.userId) conditions.push(eq(recentActivity.userId, filters.userId))
    if (filters.types && filters.types.length > 0) conditions.push(inArray(recentActivity.type, filters.types))
    if (filters.from) conditions.push(gte(recentActivity.createdAt, filters.from))
    if (filters.to) conditions.push(lt(recentActivity.createdAt, filters.to))

    const where = and(...conditions)

    const [rows, [totals]] = await Promise.all([
        db
            .select({
                id: recentActivity.id,
                userId: recentActivity.userId,
                // Prefer the name captured at write time; fall back to the live
                // user record for older rows that predate the denormalised name.
                userName: sql<string | null>`COALESCE(${recentActivity.userName}, ${user.name})`,
                userImage: user.image,
                type: recentActivity.type,
                title: recentActivity.title,
                metadata: recentActivity.metadata,
                createdAt: recentActivity.createdAt,
            })
            .from(recentActivity)
            .leftJoin(user, eq(user.id, recentActivity.userId))
            .where(where)
            .orderBy(desc(recentActivity.createdAt))
            .limit(filters.limit)
            .offset(filters.offset),
        db
            .select({ count: sql<number>`COUNT(*)::int` })
            .from(recentActivity)
            .where(where),
    ])

    return { rows, total: totals?.count ?? 0 }
}

/** Distinct members who have any recorded activity, for the actor filter. */
export const getAuditActors = async (organizationId: string) => {
    return db
        .select({
            userId: recentActivity.userId,
            userName: sql<string | null>`COALESCE(MAX(${recentActivity.userName}), MAX(${user.name}))`,
        })
        .from(recentActivity)
        .leftJoin(user, eq(user.id, recentActivity.userId))
        .where(eq(recentActivity.organizationId, organizationId))
        .groupBy(recentActivity.userId)
}
