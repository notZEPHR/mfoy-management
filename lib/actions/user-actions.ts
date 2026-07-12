import {authClient} from "@/lib/auth/auth-client";
import {uploadUserImage} from "@/lib/actions/users/mutations";

type UserUpdateValues = {
    name: string;
    email: string;
    phone?: string | null | undefined;
    image?: File | string | null | undefined;
}
const MAX_BYTES = 5 * 1024 * 1024
export const updateUserData = async ({ data, currentEmail }: { data: UserUpdateValues, currentEmail?: string }) => {
    const { name, email, phone, image } = data
    const emailChanged = email !== currentEmail

    let imageUrl: string | null | undefined = undefined

    if (image instanceof File && image.size > MAX_BYTES) throw new Error("Image size exceeds the limit of 5MB")

    if (image instanceof File) {
        const formData = new FormData()
        formData.append('image', image)
        const result = await uploadUserImage(formData)
        if (result.error) throw new Error(result.error)
        imageUrl = result.url
    } else if (image === null) {
        imageUrl = null
    } else if (typeof image === 'string') {
        imageUrl = undefined
    }

    const updatePayload: { name: string; phone?: string | null; image?: string | null } = {
        name,
        phone,
    }

    if (imageUrl !== undefined) updatePayload.image = imageUrl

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