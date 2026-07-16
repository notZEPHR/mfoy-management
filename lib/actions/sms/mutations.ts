'use server'

import {apiAuthentication} from "@/lib/server/api-authentication";
import {sendSms} from "@/lib/server/beem-sms";

export const sendSmsAction = async ({ message, recipients }: { message: string, recipients: string[] }) => {
    await apiAuthentication()
    return await sendSms({ message, recipients })
}