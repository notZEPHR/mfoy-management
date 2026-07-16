'use client'

import IdleWarningDialog from "@/components/idle-warning-dialog";
import {Button} from "@/components/ui/button";
import { useState } from "react";
// import {sendSmsAction} from "@/lib/actions/sms/mutations";

const RolesWrapper = () => {
    const [open, setOpen] = useState(false)
    // const message = "This is a trial message";
    // const recipients = ['255748200569'];

    // const handleSend = async () => {
    //     const results = await sendSmsAction({ message, recipients });
    //     // if (!results.ok) {
    //     //     console.error("Failed to send SMS:", results.error);
    //     // }
    // }

    return (
        <>
            {/*<Button onClick={handleSend}>Send Message</Button>*/}
            <Button onClick={() => setOpen(true)}>Open dialog</Button>
            <IdleWarningDialog
                open={open}
                secondsLeft={60}
                onStayActive={() => setOpen(false)}
                onSignOut={() => setOpen(false)}
            />
        </>
    )
}
export default RolesWrapper