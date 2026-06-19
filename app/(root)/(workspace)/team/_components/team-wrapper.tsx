'use client'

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
import {TEAM_MEMBERS} from "@/constants/utils";
import MemberForm from "@/app/(root)/(workspace)/team/_components/member-form";
import {useOrg} from "@/lib/context/org-context";
import {TeamSkeleton} from "@/components/global-skeletons";
import {useNetwork} from "@/components/providers/network-provider";

const TeamWrapper = () => {
    const [search, setSearch] = useState("");
    const {isOrgSwitching} = useOrg()
    const {isOnline} = useNetwork()

    const members = TEAM_MEMBERS.filter(s =>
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
                <SearchInput search={search} setSearch={setSearch} placeholder="Search members..." />
                <Dialog>
                    <DialogTrigger
                        render={
                            <Button disabled={!isOnline} className="flex items-center justify-center gap-2 px-4 py-5 bg-[#214079] hover:bg-[#1A3260] text-[#FFFFFF] styled-shape rounded-lg text-sm font-bold transition-colors shadow-sm md:ml-auto cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm">
                                <UserPlus size={14} /> Invite Member
                            </Button>
                        }
                    />
                    <DialogContent className="styled-shape rounded-lg">
                        <DialogHeader className="flex flex-row gap-3 pt-3">
                            <div className="w-10 h-10 bg-[#214079]/15 styled-shape rounded-lg flex items-center justify-center">
                                <UserPlus size={18} className="text-[#214079]" />
                            </div>
                            <div className="leading-2">
                                <DialogTitle>Invite Member</DialogTitle>
                                <DialogDescription>Add and manage team members</DialogDescription>
                            </div>
                        </DialogHeader>
                        <MemberForm mode="add" />
                    </DialogContent>
                </Dialog>
            </div>

            <TeamMemberCard members={members}/>

            {members.length === 0 && (
                <div className="text-center py-20">
                    <div className="w-14 h-14 bg-muted rounded-2xl flex items-center justify-center mx-auto mb-4">
                        <Users size={22} className="text-muted-foreground" />
                    </div>
                    <p className="text-sm font-semibold text-foreground mb-1">No members found</p>
                    <p className="text-xs text-muted-foreground">Try adjusting your search or filters</p>
                </div>
            )}
        </div>
    );
}
export default TeamWrapper
