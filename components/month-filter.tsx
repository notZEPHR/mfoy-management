'use client'

import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { MONTHS } from "@/constants/utils"
import { useState } from "react"

export interface MonthYear {
    year: number
    month: number   // 1-indexed (1 = January)
}

interface MonthFilterProps {
    value: MonthYear
    onChange: (value: MonthYear) => void
}

const MonthFilter = ({ value, onChange }: MonthFilterProps) => {
    const [open, setOpen] = useState<boolean>(false)

    const label = `${MONTHS[value.month - 1]} ${value.year}`

    const setMonth = (month: number) => onChange({ ...value, month })
    const prevYear = () => onChange({ ...value, year: value.year - 1 })
    const nextYear = () => onChange({ ...value, year: value.year + 1 })

    const goToday = () => {
        const now = new Date()
        onChange({ year: now.getFullYear(), month: now.getMonth() + 1 })
        setOpen(false)
    }

    const onMonthClick = (monthNum: number) => {
        setMonth(monthNum)
        setOpen(false)
    }

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger
                render={
                    <Button
                        variant="outline"
                        className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground styled-shape rounded-lg text-sm font-bold transition-colors cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm"
                    >
                        <CalendarDays size={14} />
                        {label}
                        <ChevronDown size={12} className="text-muted-foreground" />
                    </Button>
                }
            />
            <PopoverContent className="w-64 p-3 styled-shape rounded-lg">
                {/* Year stepper */}
                <div className="flex items-center justify-between mb-3">
                    <Button
                        onClick={prevYear}
                        variant="ghost"
                        size="icon-sm"
                        className="cursor-pointer styled-shape rounded-lg"
                        aria-label="Previous year"
                    >
                        <ChevronLeft size={14} />
                    </Button>
                    <span className="text-sm font-bold text-foreground">{value.year}</span>
                    <Button
                        onClick={nextYear}
                        variant="ghost"
                        size="icon-sm"
                        className="cursor-pointer styled-shape rounded-lg"
                        aria-label="Next year"
                    >
                        <ChevronRight size={14} />
                    </Button>
                </div>

                {/* Month grid */}
                <div className="grid grid-cols-3 gap-1.5">
                    {MONTHS.map((m, i) => {
                        const monthNum = i + 1
                        const selected = monthNum === value.month
                        return (
                            <Button
                                key={m}
                                onClick={() => onMonthClick(monthNum)}
                                className={cn(
                                    "px-2 py-2 h-auto styled-shape rounded-lg text-xs font-medium transition-colors cursor-pointer",
                                    selected
                                        ? "bg-[#214079] text-white hover:bg-[#1A3260]"
                                        : "bg-transparent text-muted-foreground hover:bg-muted hover:text-foreground"
                                )}
                            >
                                {m.slice(0, 3)}
                            </Button>
                        )
                    })}
                </div>

                {/* Jump to current month */}
                <div className="mt-3 pt-3 border-t border-border">
                    <Button
                        onClick={goToday}
                        className="w-full justify-center px-3 py-1.5 h-auto styled-shape rounded-lg text-xs font-medium text-[#214079] bg-transparent hover:bg-muted transition-colors cursor-pointer"
                    >
                        This month
                    </Button>
                </div>
            </PopoverContent>
        </Popover>
    )
}

export default MonthFilter