'use client'

import {Check, Minus} from "lucide-react"
import {cn} from "@/lib/utils"
import {
    PERM_ACTIONS,
    RESOURCE_GROUPS,
    type PermAction,
    type ResourceDef,
    type RolePermissions,
} from "@/lib/permissions/catalog"

interface PermCellProps {
    on: boolean
    disabled: boolean
    applicable: boolean
    onToggle: () => void
    label: string
}

const PermCell = ({on, disabled, applicable, onToggle, label}: PermCellProps) => {
    if (!applicable) {
        return (
            <div className="flex items-center justify-center" aria-hidden>
                <Minus size={12} className="text-muted-foreground/40" />
            </div>
        )
    }
    return (
        <div className="flex items-center justify-center">
            <button
                type="button"
                role="checkbox"
                aria-checked={on}
                aria-label={label}
                disabled={disabled}
                onClick={onToggle}
                className={cn(
                    "w-5 h-5 rounded-md border flex items-center justify-center transition-colors cursor-pointer",
                    on ? "bg-[#214079] border-[#214079] text-white" : "border-border bg-background hover:border-[#214079]/50",
                    disabled && "opacity-60 cursor-not-allowed hover:border-border",
                )}
            >
                {on && <Check size={12} strokeWidth={3} />}
            </button>
        </div>
    )
}

interface PermissionMatrixProps {
    resources: ResourceDef[]
    permissions: RolePermissions
    locked: boolean
    onToggle: (resourceKey: string, action: PermAction) => void
    onToggleRow: (resourceKey: string) => void
}

const GRID = "grid-cols-[minmax(150px,1fr)_repeat(5,52px)]"

const PermissionMatrix = ({resources, permissions, locked, onToggle, onToggleRow}: PermissionMatrixProps) => {
    const has = (resourceKey: string, action: PermAction) =>
        locked || (permissions[resourceKey]?.includes(action) ?? false)

    return (
        <div className="space-y-4">
            {RESOURCE_GROUPS.map((group) => {
                const groupResources = resources.filter((r) => r.group === group.key)
                if (groupResources.length === 0) return null

                return (
                    <div key={group.key} className="bg-card shadow-md styled-shape rounded-lg overflow-hidden">
                        <div className="px-4 py-2.5 border-b border-border bg-muted/30">
                            <p className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">{group.label}</p>
                        </div>

                        <div className="overflow-x-auto">
                            <div className="min-w-[460px]">
                                {/* Header row */}
                                <div className={cn("grid items-center px-4 py-2 border-b border-border", GRID)}>
                                    <span className="text-[11px] font-semibold text-muted-foreground">Resource</span>
                                    {PERM_ACTIONS.map((a) => (
                                        <span key={a.key} className="text-[11px] font-semibold text-muted-foreground text-center">{a.label}</span>
                                    ))}
                                </div>

                                {/* Resource rows */}
                                {groupResources.map((resource) => {
                                    const enabledCount = resource.actions.filter((a) => has(resource.key, a)).length
                                    const allOn = enabledCount === resource.actions.length
                                    return (
                                        <div
                                            key={resource.key}
                                            className={cn("grid items-center px-4 py-2.5 border-b border-border last:border-b-0 hover:bg-muted/20 transition-colors", GRID)}
                                        >
                                            <div className="min-w-0 pr-3">
                                                <button
                                                    type="button"
                                                    disabled={locked}
                                                    onClick={() => onToggleRow(resource.key)}
                                                    className={cn(
                                                        "text-left group/row",
                                                        locked ? "cursor-default" : "cursor-pointer",
                                                    )}
                                                    title={locked ? undefined : allOn ? "Clear all" : "Grant all"}
                                                >
                                                    <p className={cn("text-sm font-medium text-foreground truncate", !locked && "group-hover/row:text-[#214079]")}>{resource.label}</p>
                                                    <p className="text-[11px] text-muted-foreground truncate">{resource.hint}</p>
                                                </button>
                                            </div>

                                            {PERM_ACTIONS.map((a) => {
                                                const applicable = resource.actions.includes(a.key)
                                                return (
                                                    <PermCell
                                                        key={a.key}
                                                        applicable={applicable}
                                                        on={applicable && has(resource.key, a.key)}
                                                        disabled={locked}
                                                        onToggle={() => onToggle(resource.key, a.key)}
                                                        label={`${a.label} ${resource.label}`}
                                                    />
                                                )
                                            })}
                                        </div>
                                    )
                                })}
                            </div>
                        </div>
                    </div>
                )
            })}
        </div>
    )
}

export default PermissionMatrix
