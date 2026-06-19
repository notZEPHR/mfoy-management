"use client";

import {useNetwork} from "@/components/providers/network-provider";
import {Wifi, WifiOff} from "lucide-react";
import React, {useRef, useState} from "react";
import {cn} from "@/lib/utils";

export function OfflineBanner() {
    const {isOnline} = useNetwork();
    const [showOnlineBanner, setShowOnlineBanner] = useState(false)
    const [isExiting, setIsExiting] = useState(false)
    const prevOnlineStatus = useRef<boolean | null>(null)

    React.useEffect(() => {
        const wasOnline = prevOnlineStatus.current;
        if (wasOnline === false && isOnline) {
            setShowOnlineBanner(true)
            setIsExiting(false)

            const timer = setTimeout(() => {
                setIsExiting(true)
                setTimeout(() => setShowOnlineBanner(false), 300)
            }, 3000)

            prevOnlineStatus.current = isOnline;

            return () => clearTimeout(timer)
        }

        prevOnlineStatus.current = isOnline;
    }, [isOnline])


    if (!isOnline) {
        return (
            <div
                className="offline-banner">
                <WifiOff className="h-4 w-4"/>
                <span>You are currently offline. Some features may be limited.</span>
            </div>
        )
    }

    if (showOnlineBanner) {
        return (
            <div
                className={cn("online-banner", isExiting && "animate-out slide-out-to-top")}>
                <Wifi className="h-4 w-4"/>
                <span>You are back online. All features are active.</span>
            </div>
        )
    }

    return null;
}