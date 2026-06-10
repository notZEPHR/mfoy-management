'use client'

import {authClient} from "@/lib/auth/auth-client";
import {useRouter} from "next/navigation";
import {useState} from "react";
import {toast} from "sonner";
import {Button} from "@/components/ui/button";
import {Spinner} from "@/components/ui/spinner";

const Unauthorized = () => {
    const {replace} = useRouter()
    const [loading, setLoading] = useState(false)

    const handleSignOut = async () => {
        setLoading(true)
        try {
            await authClient.signOut({
                fetchOptions: {
                    onSuccess: () => {
                        replace("/sign-in")
                    }
                }
            })
        } catch (error) {
            console.error(error);
            toast.error("Failed to log out. Try again.");
        } finally {
            setLoading(false)
        }
    }
    return (
        <main className="flex items-center justify-center px-4 text-center h-screen">
            <div className="space-y-6">
                <div className="space-y-4">
                    <h1 className="text-4xl font-bold text-ring">401 - Unauthorized</h1>
                    <p className="text-muted-foreground">
                        Please log out and sign in again. If the issue persist <br/> please contact support
                    </p>
                </div>
                <div>
                    <Button
                        className="cursor-pointer"
                        onClick={handleSignOut}
                        disabled={loading}
                    >
                        {loading ? (
                            <Spinner className="h-5 w-5"/>
                        ) : (
                            "Sign Out"
                        )}
                    </Button>
                </div>
            </div>
        </main>
    )
}
export default Unauthorized
