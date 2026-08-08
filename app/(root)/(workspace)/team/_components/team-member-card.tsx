import {Badge} from "@/components/ui/badge";
import {Can} from "@/lib/permissions/client";
import {Calendar, Edit2, Mail, Mars, Phone, Send, Trash2, UserRoundPen, Venus} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger
} from "@/components/ui/alert-dialog";
import {Staff, Roles, Status} from "@/types/utils";
import {formatMonthYear, getAvatarFallback, getStaffStatusBadge} from "@/lib/utils";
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
import Image from "next/image";
import {Spinner} from "@/components/ui/spinner";
import { useState } from "react";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {deleteMember} from "@/lib/actions/staff/mutations";
import {useOrg} from "@/lib/context/org-context";
import {resendInvitationMember} from "@/lib/actions/users/mutations";

interface TeamMemberCardProps {
    members: Staff[]
}

const TeamMemberCard = ({ members }: TeamMemberCardProps) => {
    const {isOnline} = useNetwork()
    const {activeOrganization, role} = useOrg()
    const [deleteMemberId, setDeleteMemberId] = useState<string | null>(null)
    const [editMemberId, setEditMemberId] = useState<string | null>(null);
    const [isFormComplete, setIsFormComplete] = useState(false)

    const orgId = activeOrganization?.id
    const queryClient = useQueryClient()
    const {mutate: removeMember, isPending: removingMember} = useMutation({
        mutationKey: ['remove-member'],
        mutationFn: ({ memberId, email }: { memberId: string, email?: string | null }) => deleteMember(memberId, email),
        onMutate: () => {
            const toastId = toast.loading('Deleting member...')
            return { toastId }
        },
        onSuccess: (_data, _values, context) => {
            toast.dismiss(context?.toastId)
            setDeleteMemberId(null)
            toast.success('Member deleted')
            queryClient.invalidateQueries({ queryKey: ['staff', orgId] })
            queryClient.invalidateQueries({ queryKey: ['activities', orgId]})
            queryClient.invalidateQueries({ queryKey: ["receptionists", orgId]})
        },
        onError: (_error, _values, context) => {
            toast.dismiss(context?.toastId)
        }
    })

    const {mutate: resendInvite, isPending: resendingInvite} = useMutation({
        mutationKey: ['resend-invite'],
        mutationFn: (member: Staff) => resendInvitationMember(member.email, member.role),
        onMutate: () => {
            const toastId = toast.loading('Resending invitation...')
            return { toastId}
        },
        onSuccess: (_data, _values, context) => {
            toast.dismiss(context?.toastId)
            toast.success('Invitation resent')
            queryClient.invalidateQueries({ queryKey: ['staff', orgId] })
            queryClient.invalidateQueries({ queryKey: ['activities', orgId]})
        },
        onError: (_error, _values, context) => {
            toast.dismiss(context?.toastId)
        }
    })


    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {members.map((member) => {
                const isInvited = !member.userId && !!member.email;
                const canResend = isInvited && member.invitationStatus !== "accepted"
                const badge = getStaffStatusBadge(member)
                const BadgeIcon = badge.Icon

                return (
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
                                <p className="text-sm font-bold text-foreground truncate capitalize">{member.name}</p>
                                <p className="text-xs text-[#214079] font-semibold capitalize">{member.position}</p>
                                <p className="text-xs text-muted-foreground truncate capitalize">{member.role}</p>
                            </div>
                            <Badge className={`mt-1 uppercase text-[11px] inline-flex items-center gap-1 ${badge.className}`}>
                                <BadgeIcon size={9} />
                                {badge.label}
                            </Badge>
                        </div>
                        <div className="space-y-2 border-t border-border pt-3.5">
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                {member.gender === "male"
                                    ? <Mars size={13} className="shrink-0" />
                                    : <Venus size={13} className="shrink-0" />
                                }
                                <span className="truncate capitalize">{member.gender}</span>
                            </div>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <Phone size={11} className="shrink-0" />
                                <span className="truncate">{member.phone}</span>
                            </div>
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                                <div className="flex items-center gap-2">
                                    <Calendar size={11} />
                                    <span>Joined {formatMonthYear(member.createdAt)}</span>
                                </div>
                            </div>
                            {member.email ? (
                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                    <Mail size={11} className="shrink-0" />
                                    <span className="truncate">{member.email}</span>
                                </div>
                            ) : (
                                <div className="h-4"></div>
                            )}
                        </div>
                        <div className="flex gap-2 mt-4 pt-3.5 border-t border-border">
                            <Can resource="team" action="edit">
                                <Dialog open={editMemberId === member.id} onOpenChange={(open) => {
                                    setEditMemberId(open ? member.id : null)
                                    if (!open) setIsFormComplete(false);
                                }}>
                                    <DialogTrigger
                                        render={
                                            <Button disabled={resendingInvite} className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 styled-shape rounded-lg shadow-sm bg-card hover:bg-muted text-xs font-semibold text-foreground transition-colors cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm">
                                                <Edit2 size={11} /> Edit
                                            </Button>
                                        }
                                    />
                                    <DialogContent className="styled-shape rounded-lg">
                                        {!isFormComplete && (
                                            <DialogHeader className="flex flex-row gap-3 pt-3">
                                                <div className="w-10 h-10 bg-[#214079]/15 styled-shape rounded-lg flex items-center justify-center">
                                                    <UserRoundPen size={18} className="text-[#214079]" />
                                                </div>
                                                <div className="leading-2">
                                                    <DialogTitle>Edit Member</DialogTitle>
                                                    <DialogDescription>Update team member information</DialogDescription>
                                                </div>
                                            </DialogHeader>
                                        )}
                                        <MemberForm
                                            mode="edit"
                                            onCompleteChange={setIsFormComplete}
                                            onClose={() => setEditMemberId(null)}
                                            defaultValues={
                                                {
                                                    id: member.id,
                                                    organizationId: member.organizationId,
                                                    isUser: !!member.userId,
                                                    name: member.name,
                                                    gender: member.gender,
                                                    email: member.email ?? "",
                                                    phone: member.phone,
                                                    role: member.role as Roles,
                                                    position: member.position ?? "",
                                                    isReceptionist: member.isReceptionist,
                                                    status: member.status as Status,
                                                    image: member.image,
                                                }
                                            }
                                        />
                                    </DialogContent>
                                </Dialog>
                            </Can>
                            {(canResend && role === 'owner') && (
                                <Button
                                    onClick={() => resendInvite(member)}
                                    disabled={!isOnline || resendingInvite}
                                    title="Resend invitation"
                                    className="flex items-center justify-center gap-1.5 px-3 py-2 styled-shape rounded-lg shadow-sm bg-card hover:bg-muted text-xs font-semibold text-foreground transition-colors cursor-pointer active:translate-y-0.5 active:shadow-sm"
                                >
                                    {resendingInvite ? <Spinner className="h-4 w-4"/> : <><Send className="h-3 w-3" />Resend</>}
                                </Button>
                            )}
                            <Can resource="team" action="delete">
                                <AlertDialog
                                    open={deleteMemberId === member.id}
                                    onOpenChange={(open) => setDeleteMemberId(open ? member.id : null)}
                                >
                                    <AlertDialogTrigger
                                        render={
                                            <Button disabled={resendingInvite} variant="destructive" size="icon-sm" title="Delete" className="styled-shape rounded-lg cursor-pointer shadow-md transition-all active:scale-95 active:translate-y-0.5 active:shadow-sm">
                                                <Trash2 size={12} />
                                            </Button>
                                        }
                                    />
                                    <AlertDialogContent className="styled-shape rounded-lg">
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>Delete Team Member</AlertDialogTitle>
                                            <AlertDialogDescription>Are you sure you want to delete this member? This action will also remove them from the organization and cannot be undone</AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel
                                                disabled={removingMember}
                                                className="cursor-pointer styled-shape rounded-lg"
                                            >
                                                Cancel
                                            </AlertDialogCancel>
                                            <Button
                                                onClick={() => removeMember({ memberId: member.id, email: member.email })}
                                                disabled={!isOnline || removingMember}
                                                className="bg-destructive text-white hover:bg-destructive/90 cursor-pointer styled-shape rounded-lg"
                                            >
                                                {removingMember ? <Spinner className="h-4 w-4" /> : "Delete Member"}
                                            </Button>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </Can>
                        </div>
                    </div>
                )
            })}
        </div>
    )
}
export default TeamMemberCard
