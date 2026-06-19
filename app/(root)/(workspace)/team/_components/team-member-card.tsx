import {Badge} from "@/components/ui/badge";
import {Calendar, Clock, Edit2, Mail, Phone, Trash2, UserCheck, UserRoundPen} from "lucide-react";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger
} from "@/components/ui/alert-dialog";
import {Member, Roles, Status} from "@/types/utils";
import {getAvatarFallback} from "@/lib/utils";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger
} from "@/components/ui/dialog";
import MemberForm from "@/app/(root)/(workspace)/team/_components/member-form";
import {useNetwork} from "@/components/providers/network-provider";

interface TeamMemberCardProps {
    members: Member[]
}

const TeamMemberCard = ({ members }: TeamMemberCardProps) => {
    const {isOnline} = useNetwork()

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {members.map((member) => (
                <div key={member.id} className="bg-card shadow-md styled-shape rounded-lg p-5 hover:shadow-lg transition-all group">
                    <div className="flex items-start gap-3.5 mb-4">
                        {member.image ? (
                            <Image
                                src={member.image}
                                alt={member.name}
                                width={60}
                                height={60}
                                className="w-12 h-12 styled-shape rounded-lg object-cover bg-muted shrink-0"
                            />
                        ) : (
                            <div className="w-15 h-15">
                                <div className="w-full h-full styled-shape rounded-lg bg-muted/30 flex items-center justify-center">
                                    <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center shrink-0">
                                        <span className="text-muted-foreground text-lg font-bold">{getAvatarFallback(member.name)}</span>
                                    </div>
                                </div>
                            </div>
                        )}
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-foreground truncate">{member.name}</p>
                            <p className="text-xs text-[#214079] font-semibold">{member.role}</p>
                            <p className="text-xs text-muted-foreground truncate">{member.organization}</p>
                        </div>
                        <Badge className={`mt-1 uppercase text-[11px] ${member.status === "active" ? "bg-emerald-500/10 text-emerald-600" : "bg-amber-500/20 text-amber-600"}`}>
                            {member.status === "active" ? <UserCheck size={9} /> : <Clock size={9} />}
                            {member.status === "active" ? "Active" : "On Leave"}
                        </Badge>
                    </div>
                    <div className="space-y-2 border-t border-border pt-3.5">
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Phone size={11} className="shrink-0" />
                            <span className="truncate">{member.phone}</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Mail size={11} className="shrink-0" />
                            <span className="truncate">{member.email}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <div className="flex items-center gap-2">
                                <Calendar size={11} />
                                <span>Joined {member.joined}</span>
                            </div>
                            <span className="text-[10px]">Active {member.lastActive}</span>
                        </div>
                    </div>
                    <div className="flex gap-2 mt-4 pt-3.5 border-t border-border">
                        <Dialog>
                            <DialogTrigger
                                render={
                                    <Button className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 styled-shape rounded-lg shadow-sm bg-card hover:bg-muted text-xs font-semibold text-foreground transition-colors cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm">
                                        <Edit2 size={11} /> Edit
                                    </Button>
                                }
                            />
                            <DialogContent className="styled-shape rounded-lg">
                                <DialogHeader className="flex flex-row gap-3 pt-3">
                                    <div className="w-10 h-10 bg-[#214079]/15 styled-shape rounded-lg flex items-center justify-center">
                                        <UserRoundPen size={18} className="text-[#214079]" />
                                    </div>
                                    <div className="leading-2">
                                        <DialogTitle>Edit Member</DialogTitle>
                                        <DialogDescription>Update team member information</DialogDescription>
                                    </div>
                                </DialogHeader>
                                <MemberForm
                                    mode="edit"
                                    defaultValues={
                                        {
                                            id: member.id,
                                            organizationId: "",
                                            isUser: member.isUser,
                                            name: member.name,
                                            email: member.email ?? "",
                                            phone: member.phone,
                                            role: member.role as Roles,
                                            status: member.status as Status,
                                            image: member.image,
                                        }
                                    }
                                />
                            </DialogContent>
                        </Dialog>
                        <AlertDialog>
                            <AlertDialogTrigger
                                render={
                                    <Button variant="destructive" size="icon-sm" title="Delete" className="styled-shape rounded-lg cursor-pointer shadow-md transition-all active:scale-95 active:translate-y-0.5 active:shadow-sm">
                                        <Trash2 size={12} />
                                    </Button>
                                }
                            />
                            <AlertDialogContent className="styled-shape rounded-lg">
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Delete Team Member</AlertDialogTitle>
                                    <AlertDialogDescription>Are you sure you want to delete this member? This action cannot be undone</AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel
                                        className="cursor-pointer styled-shape rounded-lg"
                                    >
                                        Cancel
                                    </AlertDialogCancel>
                                    <Button
                                        disabled={!isOnline}
                                        className="bg-destructive text-white hover:bg-destructive/90 cursor-pointer styled-shape rounded-lg"
                                    >
                                        Delete
                                    </Button>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </div>
                </div>
            ))}
        </div>
    )
}
export default TeamMemberCard
