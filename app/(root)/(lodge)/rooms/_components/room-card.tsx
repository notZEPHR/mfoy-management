import {useState} from "react";
import {roomGradientColor} from "@/lib/utils";
import {Calendar, Wrench, CircleCheckBig , Edit2} from "lucide-react";
import RoomStatusBadge from "@/app/(root)/(lodge)/rooms/_components/room-status-badge";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger
} from "@/components/ui/dialog";
import {Button} from "@/components/ui/button";
import BookingForm from "@/app/(root)/(lodge)/bookings/_components/booking-form";
import MaintenanceForm from "@/app/(root)/(lodge)/rooms/_components/maintenance-form";
import {Room} from "@/types/utils";
import RoomForm from "@/app/(root)/(lodge)/rooms/_components/room-form";

interface RoomCardProps {
    filtered: Room[]
}

const RoomCard = ({ filtered }: RoomCardProps) => {
    const [maintenance, setMaintenance] = useState<Set<string>>(new Set())

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filtered.map((room) => (
                <div key={room.id} className="bg-card border border-border rounded-xl overflow-hidden hover:shadow-xl transition-all duration-200 group">
                    <div className="relative h-40 overflow-hidden" style={{ background: `linear-gradient(135deg, ${roomGradientColor(room.status)}22 0%, ${roomGradientColor(room.status)}08 60%, transparent 100%)` }}>
                            <span
                                className="absolute -bottom-3 right-5 font-bebas select-none pointer-events-none text-foreground"
                                style={{ fontSize: "140px", lineHeight: 1, opacity: 0.07, letterSpacing: "-2px" }}
                            >
                                {room.number}
                            </span>
                        <div className="absolute top-2.5 right-2.5"><RoomStatusBadge status={room.status} /></div>
                        <div className="absolute inset-0 right-0.5 flex items-center justify-center">
                                <span className="font-bebas text-foreground/50 tracking-wide" style={{ fontSize: "48px", lineHeight: 1 }}>
                                    {room.number}
                                </span>
                        </div>
                    </div>
                    <div className="flex flex-col justify-between p-4">
                        <div>
                            <div className="flex items-start justify-between mb-2.5">
                                <div>
                                    <p className="text-sm font-bold text-foreground leading-tight">{room.type}</p>
                                </div>
                                <p className="text-sm font-bold text-[#C4A84C] shrink-0">${room.price}<span className="text-[10px] text-muted-foreground font-normal">/night</span></p>
                            </div>
                            {room.status === "occupied" && room.guest && (
                                <div className="bg-[#C4A84C]/8 border border-[#C4A84C]/15 rounded-lg p-2.5 mb-2.5">
                                    <p className="text-xs font-semibold text-foreground">{room.guest}</p>
                                    <p className="text-[10px] text-muted-foreground">{room.checkIn} → {room.checkOut}</p>
                                </div>
                            )}
                            {(room.status === "maintenance" || maintenance.has(room.id)) && (
                                <div className="bg-amber-500/8 border border-amber-500/15 rounded-lg p-4.5 flex items-center gap-2 mb-2.5">
                                    <Wrench size={11} className="text-amber-500" />
                                    <p className="text-[10px] text-amber-600 font-medium">Under maintenance</p>
                                </div>
                            )}
                        </div>
                        <div className="flex flex-col gap-3">
                            {(room.status === "available" && !maintenance.has(room.id)) && (
                                <Dialog>
                                    <DialogTrigger
                                        render={
                                            <Button className="w-full p-6.5 text-xs font-bold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 rounded-lg transition-colors border border-emerald-500/15 cursor-pointer">
                                                Assign
                                            </Button>
                                        }
                                    />
                                    <DialogContent>
                                        <DialogHeader className="flex flex-row gap-3 pt-3">
                                            <div className="w-10 h-10 bg-[#C4A84C]/15 rounded-xl flex items-center justify-center">
                                                <Calendar size={18} className="text-[#C4A84C]" />
                                            </div>
                                            <div className="leading-2">
                                                <DialogTitle>New Booking</DialogTitle>
                                                <DialogDescription>Add and manage bookings in your organization</DialogDescription>
                                            </div>
                                        </DialogHeader>
                                        <BookingForm mode="add" />
                                    </DialogContent>
                                </Dialog>
                            )}
                            <div className="flex gap-3">
                                <Dialog>
                                    <DialogTrigger
                                        render={
                                            <Button className="flex-1 bg-card py-2 text-xs font-bold rounded-lg transition-colors border border-primary/20 text-primary hover:bg-primary/8 cursor-pointer">
                                                <Edit2 size={10} className="inline mr-1" />Edit Room
                                            </Button>
                                        }
                                    />
                                    <DialogContent>
                                        <DialogHeader className="flex flex-row gap-3 pt-3">
                                            <div className="w-10 h-10 bg-[#C4A84C]/15 rounded-xl flex items-center justify-center">
                                                <Wrench size={18} className="text-[#C4A84C]" />
                                            </div>
                                            <div className="leading-2">
                                                <DialogTitle>Edit room</DialogTitle>
                                                <DialogDescription>Room {room.number} — {room.type}</DialogDescription>
                                            </div>
                                        </DialogHeader>
                                        <RoomForm
                                            mode="edit"
                                            defaultValues={
                                                {
                                                    number: room.number,
                                                    type: room.type,
                                                    price: room.price,
                                                    status: room.status
                                                }
                                            }
                                        />
                                    </DialogContent>
                                </Dialog>
                                {(room.status !== "maintenance" && !maintenance.has(room.id)) && (
                                    <Dialog>
                                        <DialogTrigger
                                            render={
                                                <Button className="flex-1 bg-card py-2 text-xs font-bold rounded-lg transition-colors border border-amber-500/20 text-amber-600 hover:bg-amber-500/8 cursor-pointer">
                                                    <Wrench size={10} className="inline mr-1" />Maintenance
                                                </Button>
                                            }
                                        />
                                        <DialogContent>
                                            <DialogHeader className="flex flex-row gap-3 pt-3">
                                                <div className="w-10 h-10 bg-[#C4A84C]/15 rounded-xl flex items-center justify-center">
                                                    <Wrench size={18} className="text-[#C4A84C]" />
                                                </div>
                                                <div className="leading-2">
                                                    <DialogTitle>Log Maintenance</DialogTitle>
                                                    <DialogDescription>Room {room.number} — {room.type}</DialogDescription>
                                                </div>
                                            </DialogHeader>
                                            <MaintenanceForm onSubmit={() => setMaintenance(prev => new Set(prev).add(room.id))} />
                                        </DialogContent>
                                    </Dialog>
                                )}
                                {(room.status === "maintenance" || maintenance.has(room.id)) && (
                                    <Button className="flex-1 bg-card py-2 text-xs font-bold rounded-lg transition-colors border border-emerald-500/20 text-emerald-600 hover:bg-emerald-500/8 cursor-pointer">
                                        <CircleCheckBig  size={12} className="inline mr-1"/> Maintenance complete
                                    </Button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    )
}
export default RoomCard
