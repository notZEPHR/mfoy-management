'use client'

import {useMemo, useState} from "react"
import {keepPreviousData, useMutation, useQuery, useQueryClient} from "@tanstack/react-query"
import {toast} from "sonner"
import {Button} from "@/components/ui/button"
import {Shield, ShieldCheck, Lock, Users, Check, RotateCcw, Sparkles} from "lucide-react"
import {cn} from "@/lib/utils"
import {useOrg} from "@/lib/context/org-context"
import PermissionMatrix from "./permission-matrix"
import {resourcesForOrgType, type PermAction, type RolePermissions} from "@/lib/permissions/catalog"
import {listRoles, listRoleMembers, type RoleView} from "@/lib/actions/roles/queries"
import {saveRolePermissions, applyRecommendedDefaults} from "@/lib/actions/roles/mutations"
import {RolesSkeleton} from "@/components/global-skeletons";

const clone = (p: RolePermissions): RolePermissions => JSON.parse(JSON.stringify(p))

const initials = (name: string) =>
    name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("") || "?"

const ACCENT: Record<string, string> = {
    owner: "bg-[#214079]/12 text-[#214079]",
    admin: "bg-emerald-500/12 text-emerald-600",
    member: "bg-amber-500/12 text-amber-600",
}

const RolesWrapper = () => {
    const {activeOrganization, role: viewerRole, isOrgLoading} = useOrg()
    const orgId = activeOrganization?.id
    const orgType = activeOrganization?.type as "hardware" | "lodge" | undefined
    const isOwner = viewerRole === "owner"

    const [selectedSlug, setSelectedSlug] = useState("owner")
    // Unsaved edits for the currently selected role. null = in sync with server.
    const [draft, setDraft] = useState<RolePermissions | null>(null)

    const scopedResources = useMemo(() => resourcesForOrgType(orgType), [orgType])

    const {data: roles = [], isLoading: rolesLoading} = useQuery({
        queryKey: ["roles", orgId],
        queryFn: () => listRoles(),
        enabled: !!orgId && isOwner,
        placeholderData: keepPreviousData,
    })

    const {data: members = [], isLoading: membersLoading} = useQuery({
        queryKey: ["role-members", orgId],
        queryFn: () => listRoleMembers(),
        enabled: !!orgId && isOwner,
        staleTime: 5 * 60 * 1000,
    })

    const queryClient = useQueryClient()

    const selectedRole = roles.find((r) => r.slug === selectedSlug) ?? roles[0]
    const activeSlug = selectedRole?.slug ?? "owner"
    const locked = activeSlug === "owner"
    const serverPerms = selectedRole?.permissions ?? {}
    const effectivePerms = draft ?? serverPerms

    const dirty = draft !== null && JSON.stringify(draft) !== JSON.stringify(serverPerms)

    const roleMembers = (slug: string) => members.filter((m) => m.role?.split(",").map((t) => t.trim()).includes(slug))
    const selectedMembers = roleMembers(activeSlug)

    const enabledCount = useMemo(() => {
        if (locked) return scopedResources.reduce((n, r) => n + r.actions.length, 0)
        return scopedResources.reduce((n, r) => n + (effectivePerms[r.key]?.filter((a) => r.actions.includes(a)).length ?? 0), 0)
    }, [locked, effectivePerms, scopedResources])
    const totalCount = useMemo(() => scopedResources.reduce((n, r) => n + r.actions.length, 0), [scopedResources])

    const select = (slug: string) => {
        setSelectedSlug(slug)
        setDraft(null)
    }

    // View is a prerequisite: granting anything grants View; revoking View clears
    // the resource. Mirrors how the app's screens gate on read access.
    const toggle = (resourceKey: string, action: PermAction) => {
        setDraft(() => {
            const base = clone(draft ?? serverPerms)
            const current = new Set(base[resourceKey] ?? [])
            if (current.has(action)) {
                current.delete(action)
                if (action === "view") current.clear()
            } else {
                current.add(action)
                if (action !== "view") current.add("view")
            }
            base[resourceKey] = [...current]
            return base
        })
    }

    const toggleRow = (resourceKey: string) => {
        const resource = scopedResources.find((r) => r.key === resourceKey)
        if (!resource) return
        setDraft(() => {
            const base = clone(draft ?? serverPerms)
            const allOn = resource.actions.every((a) => (base[resourceKey] ?? []).includes(a))
            base[resourceKey] = allOn ? [] : [...resource.actions]
            return base
        })
    }

    const {mutate: save, isPending: saving} = useMutation({
        mutationFn: () => saveRolePermissions(activeSlug, draft ?? serverPerms),
        onMutate: () => {
            const toastId = toast.loading("Saving Permissions")
            return { toastId }
        },
        onSuccess: (data, _values, context) => {
            toast.dismiss(context?.toastId)
            toast.success(`${selectedRole?.name} permissions saved`)
            // Write the saved values into the cache before clearing the draft, so
            // the UI never falls back to the stale pre-edit values (no flicker).
            queryClient.setQueryData<RoleView[]>(["roles", orgId], (old) =>
                old?.map((r) => (r.slug === activeSlug ? {...r, permissions: data} : r)),
            )
            setDraft(null)
            // The current viewer's own access may have just changed.
            queryClient.invalidateQueries({queryKey: ["my-permissions"]})
        },
        onError: (_error, _values, context) => {
            toast.dismiss(context?.toastId)
        },
    })

    const {mutate: applyDefaults, isPending: applying} = useMutation({
        mutationFn: () => applyRecommendedDefaults(activeSlug),
        onMutate: () => {
            const toastId = toast.loading("Saving Permissions")
            return { toastId }
        },
        onSuccess: (data, _values, context) => {
            toast.dismiss(context?.toastId)
            toast.success("Recommended defaults applied")
            queryClient.setQueryData<RoleView[]>(["roles", orgId], (old) =>
                old?.map((r) => (r.slug === activeSlug ? {...r, permissions: data} : r)),
            )
            setDraft(null)
            queryClient.invalidateQueries({queryKey: ["my-permissions"]})
        },
        onError: (_error, _values, context) => {
            toast.dismiss(context?.toastId)
        },
    })

    if (!isOrgLoading && !isOwner) {
        return (
            <div className="flex flex-col items-center justify-center text-center py-24">
                <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center mb-3">
                    <Lock size={20} className="text-muted-foreground" />
                </div>
                <p className="text-sm font-semibold text-foreground mb-1">Owner access only</p>
                <p className="text-xs text-muted-foreground">Only the organization owner can manage roles and permissions.</p>
            </div>
        )
    }

    if (rolesLoading || membersLoading || isOrgLoading) {
        return <RolesSkeleton />
    }


    return (
        <div className="space-y-5 pb-24">
            <div>
                <h2 className="text-sm font-semibold text-foreground">Roles &amp; Permissions</h2>
                <p className="text-xs text-muted-foreground mt-0.5">Define what each role can see and do across your organization.</p>
            </div>

            <div className="grid lg:grid-cols-[300px_1fr] gap-5 items-start">
                {/* Role list */}
                <div className="space-y-2">
                    {rolesLoading && roles.length === 0
                        ? Array.from({length: 3}).map((_, i) => (
                            <div key={i} className="bg-card shadow-md styled-shape rounded-lg p-3.5 h-20 animate-pulse" />
                        ))
                        : roles.map((r) => {
                            const active = r.slug === activeSlug
                            const RoleIcon = r.slug === "owner" ? ShieldCheck : Shield
                            const count = roleMembers(r.slug).length
                            return (
                                <button
                                    key={r.slug}
                                    onClick={() => select(r.slug)}
                                    className={cn(
                                        "w-full text-left bg-card shadow-md styled-shape rounded-lg p-3.5 border transition-colors cursor-pointer",
                                        active ? "border-[#214079] ring-1 ring-[#214079]/30" : "border-transparent hover:border-border",
                                    )}
                                >
                                    <div className="flex items-start gap-3">
                                        <div className={cn("w-8 h-8 styled-shape rounded-lg flex items-center justify-center shrink-0", ACCENT[r.slug] ?? ACCENT.member)}>
                                            <RoleIcon size={15} />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-semibold text-foreground truncate">{r.name}</p>
                                            <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5">{r.description}</p>
                                            <p className="text-[10px] text-muted-foreground mt-1.5 flex items-center gap-1">
                                                <Users size={10} /> {count} member{count === 1 ? "" : "s"}
                                            </p>
                                        </div>
                                    </div>
                                </button>
                            )
                        })}
                </div>

                {/* Detail + matrix */}
                {selectedRole && (
                    <div className="space-y-4">
                        <div className="bg-card shadow-md styled-shape rounded-lg p-4">
                            <div className="flex items-start justify-between gap-3 flex-wrap">
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                        <h3 className="text-sm font-bold text-foreground">{selectedRole.name}</h3>
                                        {locked && (
                                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#214079] bg-[#214079]/10 px-1.5 py-0.5 rounded-full">
                                                <Lock size={9} /> Full access
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs text-muted-foreground mt-0.5">{selectedRole.description}</p>
                                </div>
                                {activeSlug === "member" && (
                                    <Button
                                        onClick={() => applyDefaults()}
                                        disabled={applying}
                                        variant="outline"
                                        className="flex items-center gap-1.5 text-xs font-semibold styled-shape rounded-lg px-2.5 py-1.5 cursor-pointer"
                                    >
                                        <Sparkles size={13} /> Apply recommended defaults
                                    </Button>
                                )}
                            </div>

                            <div className="flex items-center justify-between gap-3 mt-3 pt-3 border-t border-border flex-wrap">
                                <div className="flex items-center gap-2">
                                    {selectedMembers.length > 0 ? (
                                        <div className="flex -space-x-2">
                                            {selectedMembers.slice(0, 5).map((m) => (
                                                <span
                                                    key={m.id}
                                                    title={m.name}
                                                    className="w-6 h-6 rounded-full bg-[#214079]/12 text-[#214079] text-[9px] font-bold flex items-center justify-center ring-2 ring-card"
                                                >
                                                    {initials(m.name)}
                                                </span>
                                            ))}
                                        </div>
                                    ) : (
                                        <span className="text-[11px] text-muted-foreground">No members</span>
                                    )}
                                    <span className="text-[11px] text-muted-foreground">
                                        {selectedMembers.length} member{selectedMembers.length === 1 ? "" : "s"}
                                    </span>
                                </div>
                                <span className="text-[11px] text-muted-foreground">
                                    <span className="font-semibold text-foreground">{enabledCount}</span> of {totalCount} permissions
                                </span>
                            </div>
                        </div>

                        {locked && (
                            <div className="flex items-center gap-2 text-[11px] text-muted-foreground px-1">
                                <Lock size={12} /> The Owner always has every permission and can&apos;t be edited.
                            </div>
                        )}

                        <PermissionMatrix
                            resources={scopedResources}
                            permissions={effectivePerms}
                            locked={locked}
                            onToggle={toggle}
                            onToggleRow={toggleRow}
                        />
                    </div>
                )}
            </div>

            {/* Sticky save bar */}
            {dirty && (
                <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-lg">
                    <div className="flex items-center justify-between gap-3 bg-card shadow-lg border border-border styled-shape rounded-xl px-4 py-3">
                        <p className="text-xs font-medium text-foreground">Unsaved changes to {selectedRole?.name}</p>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                onClick={() => setDraft(null)}
                                disabled={saving}
                                className="flex items-center gap-1.5 text-xs font-semibold styled-shape rounded-lg px-3 py-2 cursor-pointer"
                            >
                                <RotateCcw size={13} /> Discard
                            </Button>
                            <Button
                                onClick={() => save()}
                                disabled={saving}
                                className="flex items-center gap-1.5 text-xs font-semibold bg-[#214079] hover:bg-[#1A3260] text-white styled-shape rounded-lg px-3 py-2 cursor-pointer"
                            >
                                <Check size={13} /> Save changes
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

export default RolesWrapper
