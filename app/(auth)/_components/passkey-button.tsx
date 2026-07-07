"use client"

import React from 'react'
import {Button} from "@/components/ui/button";
import {authClient} from "@/lib/auth/auth-client";
import {useRouter} from "next/navigation";
import {toast} from "sonner";
import {FingerprintPattern} from "lucide-react";
import {Spinner} from "@/components/ui/spinner";
import {useAuth} from "@/lib/context/auth-context";

interface PasskeyButtonProps {
    disabled?: boolean;
}

const PasskeyButton = ({disabled}: PasskeyButtonProps) => {
    const {passkeySignIn} = useAuth()
    const {push} = useRouter()
    const {refetch} = authClient.useSession()
    const [loading, setLoading] = React.useState(false);

    React.useEffect(() => {
        authClient.signIn.passkey({
            autoFill: true,
        }, {
            onSuccess: () => {
                refetch()
                push("/")
            }
        })
    }, [refetch, push]);

    const handlePasskeySignIn = async () => {
        setLoading(true);
        try {
            await passkeySignIn(undefined, {
                onSuccess: () => {
                    toast.success("Sign in successfully")
                    refetch()
                    push("/")
                }
            })
        } catch (error) {
            console.error(error)
            toast.error("Failed to sign in with passkey")
        } finally {
            setLoading(false);
        }
    }

    return (
        <Button
            variant="outline"
            type="button"
            disabled={loading || disabled}
            className="shadow-md mt-4 w-full py-5 border border-border styled-shape rounded-lg text-sm text-foreground hover:bg-muted/50 transition-colors flex items-center justify-center gap-2.5 cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm"
            onClick={handlePasskeySignIn}
        >
            {loading ? (
                <Spinner className="h-4 w-4 border-primary"/>
            ) : (
                <>
                    <FingerprintPattern  size={20}/> Use Passkey
                </>
            )}
        </Button>
    )
}
export default PasskeyButton
