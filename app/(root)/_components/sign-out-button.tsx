'use client'

import {Button} from "@/components/ui/button";
import {useAuth} from "@/lib/context/auth-context";
import { LogOut  } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

const SignOutButton = () => {
    const {signOut} = useAuth()
    const {refresh} = useRouter()

    const handleSignOut = async () => {
        const toastId = toast.loading("Signing out...")
        try {
            await signOut()
            toast.dismiss(toastId)
            toast.success("Signed out")
            refresh()
        } catch (error: any) {
            toast.dismiss(toastId)
            toast.error(error.message || "Failed to sign out. Try again.");
        }
    }
    return (
        <Button
            title="sign out"
            variant="ghost"
            onClick={handleSignOut}
            className="flex items-center shadow-md bg-background gap-2.5 px-2.5 py-2 styled-shape rounded-lg text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground transition-colors text-sm font-medium cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm"
        >
            <LogOut  size={15}/>
        </Button>
    )
}
export default SignOutButton
