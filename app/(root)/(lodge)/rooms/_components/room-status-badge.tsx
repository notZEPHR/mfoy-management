import {Badge} from "@/components/ui/badge";
import {Wrench} from "lucide-react";

const RoomStatusBadge = ({ status }: { status: string }) => {
    if (status === "available") return <Badge className="bg-emerald-500/10 text-emerald-600">Available</Badge>;
    if (status === "occupied") return <Badge className="bg-amber-500/10 text-amber-600">Occupied</Badge>;
    return <Badge className="bg-red-500/10 text-red-500"><Wrench size={9} />Maintenance</Badge>;
}
export default RoomStatusBadge
