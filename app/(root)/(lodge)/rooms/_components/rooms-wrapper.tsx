'use client'

import {ROOM_FILTERS, ROOMS} from "@/constants/utils";
import FilterPills from "@/components/filter-pills";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger
} from "@/components/ui/dialog";
import {Button} from "@/components/ui/button";
import {Bed, Plus} from "lucide-react";
import InfoCard from "@/app/(root)/_components/info-card";
import {useState} from "react";
import RoomCard from "@/app/(root)/(lodge)/rooms/_components/room-card";
import RoomForm from "@/app/(root)/(lodge)/rooms/_components/room-form";

const RoomsWrapper = () => {
    const [filter, setFilter] = useState("all");

    const filtered = ROOMS.filter(r => filter === "all" || r.status === filter);

    return (
        <div>
            <div className="flex flex-col md:flex-row gap-3 mb-5 items-stretch md:items-center">
                <FilterPills filters={ROOM_FILTERS} active={filter} onClick={setFilter}/>
                <Dialog>
                    <DialogTrigger
                        render={
                            <Button className="flex items-center justify-center gap-2 px-4 py-2 bg-[#C4A84C] hover:bg-[#B89840] text-[#1A1815] rounded-xl text-sm font-bold transition-colors shadow-sm md:ml-auto cursor-pointer">
                                <Plus size={14} /> <span className="md:inline">Add Room</span>
                            </Button>
                        }
                    />
                    <DialogContent>
                        <DialogHeader className="flex flex-row gap-3 pt-3">
                            <div className="w-10 h-10 bg-[#C4A84C]/15 rounded-xl flex items-center justify-center">
                                <Bed size={18} className="text-[#C4A84C]" />
                            </div>
                            <div className="leading-2">
                                <DialogTitle>Add Room</DialogTitle>
                                <DialogDescription>Add and manage rooms in your organization</DialogDescription>
                            </div>
                        </DialogHeader>
                        <RoomForm mode="add"/>
                    </DialogContent>
                </Dialog>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-5">
                <InfoCard label="Total Rooms" value={ROOMS.length} color="text-foreground"/>
                <InfoCard label="Occupied" value={ROOMS.filter(r => r.status === "occupied").length} color="text-[#C4A84C]"/>
                <InfoCard label="Available" value={ROOMS.filter(r => r.status === "available").length} color="text-emerald-500"/>
                <InfoCard label="Maintenance" value={ROOMS.filter(r => r.status === "maintenance").length} color="text-amber-500"/>
            </div>

            <RoomCard filtered={filtered} />

            {filtered.length === 0 && (
                <div className="text-center py-20">
                    <div className="w-14 h-14 bg-muted rounded-2xl flex items-center justify-center mx-auto mb-4">
                        <Bed size={22} className="text-muted-foreground" />
                    </div>
                    <p className="text-sm font-semibold text-foreground mb-1">No rooms found</p>
                    <p className="text-xs text-muted-foreground">Try adjusting filters or add one</p>
                </div>
            )}
        </div>
    )
}

export default RoomsWrapper
