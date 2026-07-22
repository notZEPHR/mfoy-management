'use client'

import IdleWarningDialog from "@/components/idle-warning-dialog";
import {Button} from "@/components/ui/button";
import { useState } from "react";

const RolesWrapper = () => {
    const [open, setOpen] = useState(false)

    return (
        <>
            <Button onClick={() => setOpen(true)}>Open dialog</Button>
            <IdleWarningDialog
                open={open}
                secondsLeft={60}
                totalSeconds={60}
                onStayActive={() => setOpen(false)}
                onSignOut={() => setOpen(false)}
            />
        </>
    )
}
export default RolesWrapper