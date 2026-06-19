import {cn} from "@/lib/utils";
import {Button} from "@/components/ui/button";

interface FilterPillProps {
    type?: string;
    filters: {label: string, value: string}[];
    active: string;
    onClick: (filter: string) => void;
}

const FilterPills = ({ filters, active, onClick }: FilterPillProps) => {
    return (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 no-scrollbar">
            {filters.map((f) => (
                <Button
                    key={f.value}
                    onClick={() => onClick(f.value)}
                    className={cn(
                        "px-3 py-1.5 styled-shape rounded-lg text-xs font-semibold transition-colors capitalize cursor-pointer whitespace-nowrap",
                        active === f.value ? "bg-[#214079] text-[#FFFFFF] shadow-sm hover:bg-[#214079]" : "bg-muted text-muted-foreground hover:text-foreground hover:bg-muted"
                    )}
                >
                    {f.label}
                </Button>
            ))}
        </div>
    )
}
export default FilterPills
