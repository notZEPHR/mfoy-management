'use client'

import {Button} from "@/components/ui/button";
import {useAuth} from "@/lib/context/auth-context";
import { LogOut  } from "lucide-react";
import { useRouter } from "next/navigation";

const SignOutButton = () => {
    const {signOut} = useAuth()
    const {refresh} = useRouter()

    const handleSignOut = async () => {
        await signOut()
        refresh()
    }
    return (
        <Button
            title="sign out"
            variant="outline"
            onClick={handleSignOut}
            className="flex items-center bg-background gap-2.5 px-2.5 py-2 rounded-lg text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground transition-colors text-sm font-medium cursor-pointer"
        >
            <LogOut  size={15}/>
        </Button>
    )
}
export default SignOutButton
