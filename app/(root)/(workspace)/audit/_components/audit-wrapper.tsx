'use client'

import {useEffect, useMemo, useState} from "react"
import {keepPreviousData, useQuery} from "@tanstack/react-query"
import {
    Activity,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    ClipboardList,
    Users,
    ArrowRight,
} from "lucide-react"
import {Button} from "@/components/ui/button"
import {Popover, PopoverContent, PopoverTrigger} from "@/components/ui/popover"
import {Skeleton} from "@/components/ui/skeleton"
import SectionHeader from "@/components/section-header"
import SearchInput from "@/components/search-input"
import FilterPills from "@/components/filter-pills"
import {activityColors, activityIcons} from "@/constants/utils"
import {categoriesForOrgType} from "@/lib/audit"
import {cn, formatDate, formatTimeAgo} from "@/lib/utils"
import {useOrg} from "@/lib/context/org-context"
import {listAuditActors, listAuditLog, type AuditRange} from "@/lib/actions/audit/queries"

const RANGE_FILTERS: {label: string; value: AuditRange}[] = [
    {label: "All time", value: "all"},
    {label: "7 days", value: "7d"},
    {label: "30 days", value: "30d"},
    {label: "90 days", value: "90d"},
    {label: "12 months", value: "12m"},
]

const initials = (name: string | null | undefined) =>
    (name ?? "?").trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("") || "?"

// Renders a stored before/after value in a human way: dates formatted, objects
// as compact JSON, empties as an em dash.
const formatValue = (v: unknown): string => {
    if (v === null || v === undefined || v === "") return "—"
    if (typeof v === "boolean") return v ? "Yes" : "No"
    if (typeof v === "string") {
        // ISO timestamp → readable date
        if (/^\d{4}-\d{2}-\d{2}T/.test(v)) return formatDate(new Date(v), {timeStyle: "short"})
        return v
    }
    if (typeof v === "number") return v.toLocaleString()
    if (typeof v === "object") return JSON.stringify(v)
    return String(v)
}

const prettyField = (f: string) =>
    f.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase()).replace(/\bId\b/, "").trim()

const AuditWrapper = () => {
    const {activeOrganization, role} = useOrg()
    const orgId = activeOrganization?.id
    const orgType = activeOrganization?.type as "hardware" | "lodge" | undefined

    const categoryFilters = useMemo(
        () => [{label: "All", value: "all"}, ...categoriesForOrgType(orgType).map((c) => ({label: c.label, value: c.value}))],
        [orgType],
    )

    const [search, setSearch] = useState("")
    const [debounced, setDebounced] = useState("")
    const [userId, setUserId] = useState<string>("")
    const [category, setCategory] = useState("all")
    const [range, setRange] = useState<AuditRange>("all")
    const [page, setPage] = useState(1)
    const [expanded, setExpanded] = useState<Set<string>>(new Set())

    // Debounce the search box so each keystroke doesn't hit the server.
    useEffect(() => {
        const t = setTimeout(() => setDebounced(search), 300)
        return () => clearTimeout(t)
    }, [search])

    // Any filter change resets to the first page.
    useEffect(() => {
        setPage(1)
    }, [debounced, userId, category, range])

    // Switching to an org where the selected category doesn't apply (e.g. a
    // hardware "Sales" filter carried into a lodge) falls back to "All".
    useEffect(() => {
        if (!categoryFilters.some((c) => c.value === category)) setCategory("all")
    }, [categoryFilters, category])

    const {data: actors = []} = useQuery({
        queryKey: ["audit-actors", orgId],
        queryFn: () => listAuditActors(),
        enabled: !!orgId && role === "owner",
        staleTime: 5 * 60 * 1000,
    })

    const {data, isLoading, isFetching} = useQuery({
        queryKey: ["audit", orgId, debounced, userId, category, range, page],
        queryFn: () => listAuditLog({search: debounced, userId, category, range, page}),
        enabled: !!orgId && role === "owner",
        placeholderData: keepPreviousData,
    })

    const rows = data?.rows ?? []
    const total = data?.total ?? 0
    const pageCount = data?.pageCount ?? 1

    const activeActorName = useMemo(
        () => actors.find((a) => a.userId === userId)?.userName ?? "All members",
        [actors, userId],
    )

    const toggle = (id: string) =>
        setExpanded((prev) => {
            const next = new Set(prev)
            next.has(id) ? next.delete(id) : next.add(id)
            return next
        })

    return (
        <div className="space-y-5">
            <div className="flex items-center justify-between gap-4">
                <SectionHeader title="Audit Log" subtitle="Every action taken across your organization" />
                <div className="flex items-center gap-2 text-xs text-muted-foreground shrink-0">
                    <ClipboardList size={14} />
                    <span className="font-semibold text-foreground">{total.toLocaleString()}</span>
                    <span className="hidden sm:inline">records</span>
                </div>
            </div>

            {/* Filters */}
            <div className="bg-card shadow-md styled-shape rounded-lg p-4 space-y-3">
                <div className="flex items-center gap-2 flex-wrap">
                    <SearchInput search={search} setSearch={setSearch} placeholder="Search all activity…" />

                    {/* Actor filter */}
                    <Popover>
                        <PopoverTrigger
                            render={
                                <Button
                                    variant="outline"
                                    className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground styled-shape rounded-lg text-sm font-bold transition-colors cursor-pointer active:scale-95"
                                >
                                    <Users size={14} />
                                    <span className="max-w-32 truncate">{activeActorName}</span>
                                    <ChevronDown size={12} className="text-muted-foreground" />
                                </Button>
                            }
                        />
                        <PopoverContent className="w-56 p-0 styled-shape rounded-lg">
                            <div className="max-h-64 overflow-y-auto p-2 space-y-0.5">
                                <Button
                                    onClick={() => setUserId("")}
                                    className={cn(
                                        "w-full justify-start px-3 py-2 h-auto styled-shape rounded-lg text-sm font-medium transition-colors bg-transparent",
                                        userId === "" ? "text-foreground hover:bg-muted" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                                    )}
                                >
                                    All members
                                </Button>
                                {actors.map((a) => (
                                    <Button
                                        key={a.userId}
                                        onClick={() => setUserId(a.userId)}
                                        className={cn(
                                            "w-full justify-start px-3 py-2 h-auto styled-shape rounded-lg text-sm font-medium transition-colors bg-transparent",
                                            userId === a.userId ? "text-foreground hover:bg-muted" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                                        )}
                                    >
                                        <span className="truncate">{a.userName}</span>
                                    </Button>
                                ))}
                            </div>
                        </PopoverContent>
                    </Popover>
                </div>

                <div className="flex items-center justify-between gap-3 flex-wrap">
                    <FilterPills filters={categoryFilters} active={category} onClick={setCategory} />
                    <FilterPills filters={RANGE_FILTERS} active={range} onClick={(v) => setRange(v as AuditRange)} />
                </div>
            </div>

            {/* Results */}
            <div className="bg-card shadow-md styled-shape rounded-lg divide-y divide-border">
                {isLoading ? (
                    Array.from({length: 8}).map((_, i) => (
                        <div key={i} className="flex items-start gap-3 p-4">
                            <Skeleton className="w-8 h-8 styled-shape rounded-lg shrink-0" />
                            <div className="flex-1 space-y-2">
                                <Skeleton className="h-3 w-2/3 styled-shape rounded" />
                                <Skeleton className="h-2.5 w-24 styled-shape rounded" />
                            </div>
                        </div>
                    ))
                ) : rows.length === 0 ? (
                    <div className="flex flex-col items-center justify-center text-center py-16">
                        <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center mb-3">
                            <Activity size={20} className="text-muted-foreground" />
                        </div>
                        <p className="text-sm font-semibold text-foreground mb-1">No matching activity</p>
                        <p className="text-xs text-muted-foreground">Try widening the filters or clearing the search.</p>
                    </div>
                ) : (
                    rows.map((item) => {
                        const Icon = activityIcons[item.type] || Activity
                        const meta = item.metadata
                        const hasDetail = !!(meta && (meta.changes?.length || meta.before || meta.after || meta.count))
                        const isOpen = expanded.has(item.id)
                        return (
                            <div key={item.id} className={cn("p-4 transition-colors", isFetching && "opacity-70")}>
                                <div className="flex items-start gap-3">
                                    <div className={cn("w-8 h-8 styled-shape rounded-lg flex items-center justify-center shrink-0 mt-0.5", activityColors[item.type])}>
                                        <Icon size={14} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm text-foreground leading-snug">{item.title}</p>
                                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                                            <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                                                <span className="w-4 h-4 rounded-full bg-[#214079]/12 text-[#214079] text-[8px] font-bold flex items-center justify-center">
                                                    {initials(item.userName)}
                                                </span>
                                                {item.userName ?? "Unknown"}
                                            </span>
                                            <span className="text-[11px] text-muted-foreground">·</span>
                                            <span className="text-[11px] text-muted-foreground" title={formatDate(new Date(item.createdAt), {timeStyle: "short"})}>
                                                {formatTimeAgo(item.createdAt)}
                                            </span>
                                        </div>
                                    </div>
                                    {hasDetail && (
                                        <Button
                                            onClick={() => toggle(item.id)}
                                            variant="ghost"
                                            className="shrink-0 h-auto px-2 py-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground styled-shape rounded-lg cursor-pointer"
                                        >
                                            Details
                                            <ChevronDown size={12} className={cn("transition-transform", isOpen && "rotate-180")} />
                                        </Button>
                                    )}
                                </div>

                                {hasDetail && isOpen && meta && (
                                    <div className="mt-3 ml-11 rounded-lg bg-muted/40 border border-border p-3 text-xs space-y-1.5">
                                        {meta.changes && meta.changes.length > 0 && meta.changes.map((c, i) => (
                                            <div key={i} className="flex items-center gap-2 flex-wrap">
                                                <span className="font-semibold text-foreground min-w-28">{prettyField(c.field)}</span>
                                                <span className="text-muted-foreground line-through">{formatValue(c.from)}</span>
                                                <ArrowRight size={11} className="text-muted-foreground" />
                                                <span className="text-foreground font-medium">{formatValue(c.to)}</span>
                                            </div>
                                        ))}

                                        {meta.after && meta.action === "create" && (
                                            <SnapshotBlock label="Created with" data={meta.after} />
                                        )}
                                        {meta.before && meta.action === "delete" && (
                                            <SnapshotBlock label="Removed record" data={meta.before} />
                                        )}
                                        {meta.after && meta.action === "restock" && (
                                            <SnapshotBlock label="Restock" data={meta.after} />
                                        )}
                                        {typeof meta.count === "number" && (
                                            <div className="text-muted-foreground">Affected <span className="font-semibold text-foreground">{meta.count}</span> record{meta.count === 1 ? "" : "s"}.</div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )
                    })
                )}
            </div>

            {/* Pagination */}
            {pageCount > 1 && (
                <div className="flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">Page {page} of {pageCount}</p>
                    <div className="flex items-center gap-2">
                        <Button
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                            disabled={page <= 1 || isFetching}
                            variant="outline"
                            className="flex items-center gap-1 px-3 py-2 border border-border bg-background hover:bg-muted text-foreground styled-shape rounded-lg text-sm font-semibold disabled:opacity-40 cursor-pointer"
                        >
                            <ChevronLeft size={14} /> Prev
                        </Button>
                        <Button
                            onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
                            disabled={page >= pageCount || isFetching}
                            variant="outline"
                            className="flex items-center gap-1 px-3 py-2 border border-border bg-background hover:bg-muted text-foreground styled-shape rounded-lg text-sm font-semibold disabled:opacity-40 cursor-pointer"
                        >
                            Next <ChevronRight size={14} />
                        </Button>
                    </div>
                </div>
            )}
        </div>
    )
}

const SnapshotBlock = ({label, data}: {label: string; data: Record<string, unknown>}) => {
    const entries = Object.entries(data).filter(([, v]) => v !== null && v !== undefined && v !== "")
    if (entries.length === 0) return null
    return (
        <div className="space-y-1">
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground font-bold">{label}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1">
                {entries.map(([k, v]) => (
                    <div key={k} className="flex items-center gap-2">
                        <span className="text-muted-foreground min-w-24">{prettyField(k)}</span>
                        <span className="text-foreground font-medium truncate">{formatValue(v)}</span>
                    </div>
                ))}
            </div>
        </div>
    )
}

export default AuditWrapper
