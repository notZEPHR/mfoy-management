"use client"

import React from 'react'
import {Button} from "@/components/ui/button";
// import {authClient} from "@/lib/auth/auth-client";
// import {useRouter} from "next/navigation";
// import {toast} from "sonner";
import {KeySquare} from "lucide-react";
import {Spinner} from "@/components/ui/spinner";

interface PasskeyButtonProps {
    disabled?: boolean;
}

const PasskeyButton = ({disabled}: PasskeyButtonProps) => {
    // const router = useRouter()
    // const {refetch} = authClient.useSession()
    const [loading, setLoading] = React.useState(false);

    // React.useEffect(() => {
    //     authClient.signIn.passkey({
    //         autoFill: true,
    //     }, {
    //         onSuccess: () => {
    //             refetch()
    //             router.push("/")
    //         }
    //     })
    // }, [refetch, router]);

    return (
        <Button
            variant="outline"
            type="button"
            disabled={loading || disabled}
            className="cursor-pointer"
            onClick={() => {
                setLoading(true);
                // authClient.signIn.passkey(undefined, {
                //     onSuccess: () => {
                //         toast.success("Welcome back to Academiq!")
                //         setLoading(false);
                //         refetch()
                //         router.push("/")
                //     }
                // })
            }}
        >
            {loading ? (
                <Spinner className="h-4 w-4 border-primary"/>
            ) : (
                <>
                    <KeySquare/> Passkey
                </>
            )}
        </Button>
    )
}
export default PasskeyButton
