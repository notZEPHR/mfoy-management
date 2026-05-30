import {Check} from "lucide-react";

const Rule = ({met, label}: {met?: boolean, label?: string}) => {
    return (
        <div className="flex items-center gap-2">
            {
                met
                    ? (
                        <Check size={12} color="green"/>
                    )
                    : (
                        <div className="h-2 w-2 rounded-full bg-muted-foreground" />
                    )
            }
            <div className={`text-xs ${met ? 'text-green-500' : 'text-muted-foreground'}`}>
                {label}
            </div>
        </div>
    )
}
export default Rule
