import {authClient} from "@/lib/auth/auth-client";

type UserUpdateValues = {
    name: string;
    email: string;
    phone?: string | null | undefined;
}

export const updateUserData = async ({ data, currentEmail }: { data: UserUpdateValues, currentEmail?: string }) => {
    const { name, email, phone } = data
    const emailChanged = email !== currentEmail

    const [userResult, emailResult] = await Promise.all([
        authClient.updateUser({name, phone,}),
        emailChanged
            ? authClient.changeEmail({ newEmail: email, callbackURL: "/profile" })
            : Promise.resolve(null)
    ])

    if (userResult?.error) {
        throw new Error(userResult.error.message || "Failed to update profile")
    }

    if (emailResult?.error) {
        throw new Error(emailResult.error.message || "Failed to update email")
    }

    return { emailChanged }
}