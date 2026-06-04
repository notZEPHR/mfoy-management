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
import {UserPlus} from "lucide-react";
import {useState} from "react";
import TeamMemberCard from "@/app/(root)/(workspace)/team/_components/team-member-card";
import {TEAM_MEMBERS} from "@/constants/utils";
import MemberForm from "@/app/(root)/(workspace)/team/_components/member-form";

const TeamWrapper = () => {
    const [search, setSearch] = useState("");

    const members = TEAM_MEMBERS.filter(s =>
        s.name.toLowerCase().includes(search.toLowerCase()) ||
        s.role.toLowerCase().includes(search.toLowerCase()) ||
        s.status.toLowerCase().includes(search.toLowerCase())
    );
    return (
        <div>
            <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
                <SearchInput search={search} setSearch={setSearch} placeholder="Search members..." />
                <Dialog>
                    <DialogTrigger
                        render={
                            <Button className="flex items-center justify-center gap-2 px-4 py-2 bg-[#C4A84C] hover:bg-[#B89840] text-[#1A1815] rounded-xl text-sm font-bold transition-colors shadow-sm md:ml-auto cursor-pointer">
                                <UserPlus size={14} /> Invite Member
                            </Button>
                        }
                    />
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Invite Member</DialogTitle>
                            <DialogDescription>Add and manage team members</DialogDescription>
                        </DialogHeader>
                        <MemberForm mode="add" />
                    </DialogContent>
                </Dialog>
            </div>

            <TeamMemberCard members={members}/>
        </div>
    );
}
export default TeamWrapper
