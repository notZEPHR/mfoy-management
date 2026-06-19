'use client'

import { CalendarDays, ChevronDown, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { MONTHS } from "@/constants/utils"

interface MonthFilterProps {
    value: string[]
    onChange: (months: string[]) => void
}

const MonthFilter = ({ value, onChange }: MonthFilterProps) => {
    const handleToggle = (index: string) => {
        onChange(
            value.includes(index) ? value.filter(m => m !== index) : [...value, index]
        )
    }

    return (
        <Popover>
            <PopoverTrigger
                render={
                    <Button
                        variant="outline"
                        className="flex items-center gap-2 px-4 py-2 border border-border bg-background hover:bg-muted text-foreground styled-shape rounded-lg text-sm font-bold transition-colors cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm"
                    >
                        <CalendarDays size={14} />
                        {value.length === 0 ? "All months" : value.length === 1 ? value : `${value.length} months`}
                        <ChevronDown size={12} className="text-muted-foreground" />
                    </Button>
                }
            />
            <PopoverContent className="w-48 p-0 styled-shape rounded-lg">
                {value.length > 0 && (
                    <div className="px-2 pt-2">
                        <Button
                            onClick={() => onChange([])}
                            className="w-full justify-start px-3 py-1.5 h-auto styled-shape rounded-lg text-xs font-medium text-muted-foreground bg-transparent hover:bg-muted transition-colors cursor-pointer"
                        >
                            Clear selection
                        </Button>
                        <div className="mx-2 my-1.5 h-px bg-border" />
                    </div>
                )}
                <div className="overflow-y-auto max-h-52 px-2 space-y-0.5">
                    {MONTHS.map((m) => (
                        <Button
                            key={m}
                            onClick={() => handleToggle(m)}
                            className={cn(
                                "w-full flex items-center justify-start gap-3 px-3 py-2 h-auto styled-shape rounded-lg text-sm font-medium transition-colors bg-transparent",
                                value.includes(m)
                                    ? "text-foreground hover:bg-muted"
                                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                            )}
                        >
                            <div className={cn(
                                "w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors",
                                value.includes(m) ? "bg-[#214079] border-[#214079]" : "border-border bg-background"
                            )}>
                                {value.includes(m) && <Check size={10} className="text-[#FFFFFF]" strokeWidth={3} />}
                            </div>
                            <span>{m}</span>
                        </Button>
                    ))}
                </div>
            </PopoverContent>
        </Popover>
    )
}

export default MonthFilter