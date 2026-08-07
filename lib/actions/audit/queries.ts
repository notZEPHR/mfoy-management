'use server'

import {headers} from "next/headers";
import {auth} from "@/lib/auth/auth";
import {apiAuthentication} from "@/lib/server/api-authentication";
import {getAuditActors, getAuditLog} from "@/lib/dal/audit";
import {typesForCategory} from "@/lib/audit";

const PAGE_SIZE = 25

export type AuditRange = "all" | "7d" | "30d" | "90d" | "12m"

export type AuditQuery = {
    search?: string
    userId?: string
    category?: string
    range?: AuditRange
    page?: number
}

// The audit log is owner-only. Role is read from the active membership on the
// server — never trusted from the client — so a member cannot reach it by
// forging an argument.
const requireOwner = async () => {
    const member = await auth.api.getActiveMember({ headers: await headers() })
    if (member?.role !== "owner") throw new Error("Unauthorized")
}

const rangeStart = (range: AuditRange | undefined): Date | undefined => {
    if (!range || range === "all") return undefined
    const now = new Date()
    const d = new Date(now)
    switch (range) {
        case "7d": d.setDate(now.getDate() - 7); break
        case "30d": d.setDate(now.getDate() - 30); break
        case "90d": d.setDate(now.getDate() - 90); break
        case "12m": d.setMonth(now.getMonth() - 12); break
    }
    return d
}

export const listAuditLog = async (query: AuditQuery) => {
    const {organizationId} = await apiAuthentication()
    await requireOwner()

    const page = Number.isInteger(query.page) && query.page! > 0 ? query.page! : 1
    const types = typesForCategory(query.category)

    const { rows, total } = await getAuditLog(organizationId, {
        search: query.search?.trim() || undefined,
        userId: query.userId || undefined,
        types,
        from: rangeStart(query.range),
        limit: PAGE_SIZE,
        offset: (page - 1) * PAGE_SIZE,
    })

    return { rows, total, page, pageSize: PAGE_SIZE, pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)) }
}

export const listAuditActors = async () => {
    const {organizationId} = await apiAuthentication()
    await requireOwner()

    const actors = await getAuditActors(organizationId)
    return actors.filter((a) => a.userName)
}
