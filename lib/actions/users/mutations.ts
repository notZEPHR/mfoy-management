"use server"

import { auth } from "@/lib/auth/auth"
import { headers } from "next/headers"
import { s3 } from "@/lib/cloudflare/s3-client"
import { PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3"
import {keyFromUrl} from "@/lib/utils";
import {apiAuthentication} from "@/lib/server/api-authentication";
import {Roles} from "@/types/utils";

const MAX_BYTES = 5 * 1024 * 1024;

export const uploadUserImage = async (formData: FormData): Promise<{ url?: string; error?: string }> => {
    const headerList = await headers()

    const session = await auth.api.getSession({ headers: headerList })
    if (!session?.user) return { error: "Not authenticated" }

    const file = formData.get("image") as File | null
    if (!file) return { error: "No file provided" }

    if (file.size > MAX_BYTES) throw new Error("Image size exceeds the limit of 5MB")

    if (!["image/png", "image/jpeg"].includes(file.type)) {
        return { error: "Must be a PNG or JPEG image" }
    }

    const bucketName = process.env.CLOUDFLARE_PUBLIC_BUCKET_NAME!
    const userId = session.user.id
    const fileId = crypto.randomUUID()
    const key = `users/${userId}/avatar/${fileId}/${file.name}`

    try {
        const buffer = Buffer.from(await file.arrayBuffer())
        await s3.send(new PutObjectCommand({
            Bucket: bucketName,
            Key: key,
            Body: buffer,
            ContentType: file.type,
        }))

        const url = `${process.env.CLOUDFLARE_PUBLIC_BUCKET_ENDPOINT}/${key}`

        await auth.api.updateUser({
            body: { image: url },
            headers: headerList,
        })

        // optionally delete the old avatar
        if (session.user.image) {
            const oldKey = keyFromUrl(session.user.image)
            try {
                await s3.send(new DeleteObjectCommand({ Bucket: bucketName, Key: oldKey }))
            } catch (err) {
                console.error("Failed to delete old avatar:", err)
            }
        }

        return { url }
    } catch (error) {
        console.error("Avatar upload failed:", error)
        return { error: "Failed to upload image" }
    }
}

export const resendInvitationMember = async (userRole: Roles, email?: string | null, role?: string | null) => {
    if (!email || !role) throw new Error("Email and role are required")
    const {organizationId} = await apiAuthentication()

    if (userRole !== "owner") throw new Error("Unauthorized")

    await auth.api.createInvitation({
        body: {
            email,
            role: role as Roles,
            organizationId,
            resend: true,
        },
        headers: await headers(),
    })
}