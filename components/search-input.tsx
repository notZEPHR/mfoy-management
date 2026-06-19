import {Search} from "lucide-react";
import {Input} from "@/components/ui/input";

interface SearchInputProps {
    search: string;
    setSearch: (search: string) => void;
    placeholder?: string;
}

const SearchInput = ({ search, setSearch, placeholder }: SearchInputProps) => {
    return (
        <div className="flex items-center gap-2 bg-muted/50 styled-shape rounded-lg px-3.5 py-0.5 border border-border shadow-md flex-1 max-w-sm">
            <Search size={14} className="text-muted-foreground" />
            <Input
                noRing
                noBorder
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder={placeholder}
                className="bg-transparent text-sm text-foreground placeholder:text-muted-foreground flex-1 outline-none"
                aria-label="Search all sales"
            />
        </div>
    )
}
export default SearchInput
