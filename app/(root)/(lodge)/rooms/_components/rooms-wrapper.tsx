'use client'
import {Can} from "@/lib/permissions/client"

import {ROOM_FILTERS} from "@/constants/utils";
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
import RoomCard from "./room-card";
import RoomForm from "./room-form";
import {useOrg} from "@/lib/context/org-context";
import {RoomsSkeleton} from "@/components/global-skeletons";
import {useNetwork} from "@/components/providers/network-provider";
import {listRooms} from "@/lib/actions/lodge/rooms/queries";
import { useQuery } from "@tanstack/react-query";
import {Skeleton} from "@/components/ui/skeleton";

const RoomsWrapper = () => {
    const [filter, setFilter] = useState("all");
    const {isOrgSwitching, activeOrganization, isOrgLoading} = useOrg()
    const {isOnline} = useNetwork()
    const [isFormComplete, setIsFormComplete] = useState(false);

    const orgId = activeOrganization?.id;

    const { data: rooms = [], isLoading: loadingRooms } = useQuery({
        queryKey: ['rooms', orgId],
        queryFn: () => listRooms(),
        enabled: !!orgId,
        staleTime: 24 * 60 * 60 * 1000,
    })


    const isLoading = isOrgLoading || loadingRooms;

    const filtered = rooms.filter(r => filter === "all" || r.status === filter || r.type === filter);

    if (isOrgSwitching) {
        return (
            <RoomsSkeleton/>
        )
    }

    return (
        <div>
            <div className="flex flex-col md:flex-row gap-3 mb-5 items-stretch md:items-center">
                <FilterPills filters={ROOM_FILTERS} active={filter} onClick={setFilter}/>
                <Dialog onOpenChange={(open) => {
                    if (!open) {
                        setIsFormComplete(false);
                    }
                }}>
                    <Can resource="rooms" action="create">
                        <DialogTrigger
                            render={
                                <Button disabled={!isOnline} className="styled-shape rounded-lg flex items-center justify-center gap-2 px-4 py-2 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] text-sm font-bold transition-colors shadow-sm md:ml-auto cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm">
                                    <Plus size={14} /> <span className="md:inline">Add Room</span>
                                </Button>
                            }
                        />
                    </Can>
                    <DialogContent className="styled-shape rounded-lg">
                        {!isFormComplete && (
                            <DialogHeader className="flex flex-row gap-3 pt-3">
                                <div className="w-10 h-10 bg-[#214079]/15 styled-shape rounded-lg flex items-center justify-center">
                                    <Bed size={18} className="text-[#214079]" />
                                </div>
                                <div className="leading-2">
                                    <DialogTitle>Add Room</DialogTitle>
                                    <DialogDescription>Add and manage rooms in your organization</DialogDescription>
                                </div>
                            </DialogHeader>
                        )}
                        <RoomForm mode="add" onCompleteChange={setIsFormComplete}/>
                    </DialogContent>
                </Dialog>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-5">
                {(rooms || isLoading) && (
                    <>
                        <InfoCard label="Total Rooms" value={rooms.length} color="text-foreground" loading={isLoading}/>
                        <InfoCard label="Occupied" value={rooms.filter(r => r.status === "occupied").length} color="text-[#214079]" loading={isLoading}/>
                        <InfoCard label="Available" value={rooms.filter(r => r.status === "available").length} color="text-emerald-500" loading={isLoading}/>
                        <InfoCard label="Maintenance" value={rooms.filter(r => r.status === "maintenance").length} color="text-amber-500" loading={isLoading}/>
                    </>
                )}
            </div>

            {isLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {Array.from({ length: 6 }).map((_, index) => (
                        <Skeleton key={index} className="h-83 styled-shape rounded-lg group"/>
                    ))}
                </div>
            ) : filtered.length > 0 ? (
                <RoomCard filtered={filtered} />
            ) : (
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
