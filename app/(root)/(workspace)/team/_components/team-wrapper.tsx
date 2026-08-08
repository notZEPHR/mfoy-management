'use client'
import {Can} from "@/lib/permissions/client"

import SearchInput from "@/components/search-input";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger
} from "@/components/ui/dialog";
import {Button} from "@/components/ui/button";
import {UserPlus, Users} from "lucide-react";
import {useState} from "react";
import TeamMemberCard from "@/app/(root)/(workspace)/team/_components/team-member-card";
import MemberForm from "@/app/(root)/(workspace)/team/_components/member-form";
import {useOrg} from "@/lib/context/org-context";
import {TeamSkeleton} from "@/components/global-skeletons";
import {useNetwork} from "@/components/providers/network-provider";
import {listStaff} from "@/lib/actions/staff/queries";
import { useQuery } from "@tanstack/react-query";
import {Skeleton} from "@/components/ui/skeleton";

const TeamWrapper = () => {
    const [search, setSearch] = useState("");
    const {isOrgSwitching, activeOrganization, isOrgLoading} = useOrg()
    const {isOnline} = useNetwork()
    const [isFormComplete, setIsFormComplete] = useState(false)

    const orgId = activeOrganization?.id

    const {data: staff = [], isLoading: loadingStaff} = useQuery({
        queryKey: ["staff", orgId],
        queryFn: () => listStaff(),
        enabled: !!orgId,
        staleTime: Infinity,
    })

    console.log({staff})

    const isLoading = isOrgLoading || loadingStaff;

    const members = staff.filter(s =>
        s.name.toLowerCase().includes(search.toLowerCase()) ||
        s.role.toLowerCase().includes(search.toLowerCase()) ||
        s.status.toLowerCase().includes(search.toLowerCase())
    );

    if (isOrgSwitching) {
        return (
            <TeamSkeleton/>
        )
    }

    return (
        <div>
            <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
                <SearchInput search={search} setSearch={setSearch} placeholder="Search staff..." />
                <Dialog onOpenChange={(open) => {
                    if (!open) {
                        setIsFormComplete(false);
                    }
                }}>
                    <Can resource="team" action="create">
                        <DialogTrigger
                            render={
                                <Button disabled={!isOnline} className="flex items-center justify-center gap-2 px-4 py-5 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] styled-shape rounded-lg text-sm font-bold transition-colors shadow-sm md:ml-auto cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm">
                                    <UserPlus size={14} /> Add Staff
                                </Button>
                            }
                        />
                    </Can>
                    <DialogContent className="styled-shape rounded-lg">
                        {!isFormComplete && (
                            <DialogHeader className="flex flex-row gap-3 pt-3">
                                <div className="w-10 h-10 bg-[#214079]/15 styled-shape rounded-lg flex items-center justify-center">
                                    <UserPlus size={18} className="text-[#214079]" />
                                </div>
                                <div className="leading-2">
                                    <DialogTitle>Add Staff Member</DialogTitle>
                                    <DialogDescription>Add and manage organization staff</DialogDescription>
                                </div>
                            </DialogHeader>
                        )}
                        <MemberForm
                            mode="add"
                            onCompleteChange={setIsFormComplete}
                        />
                    </DialogContent>
                </Dialog>
            </div>

            {isLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {Array.from({ length: 6 }).map((_, index) => (
                        <Skeleton key={index} className="h-83 styled-shape rounded-lg group"/>
                    ))}
                </div>
            ) : members.length > 0 ? (
                <TeamMemberCard members={members} />
            ) : (
                <div className="text-center py-20">
                    <div className="w-14 h-14 bg-muted rounded-2xl flex items-center justify-center mx-auto mb-4">
                        <Users size={22} className="text-muted-foreground" />
                    </div>
                    <p className="text-sm font-semibold text-foreground mb-1">No staff found</p>
                    <p className="text-xs text-muted-foreground">Try adjusting your search or filters</p>
                </div>
            )}
        </div>
    );
}
export default TeamWrapper
