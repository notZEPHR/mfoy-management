import {db} from "@/drizzle";
import {staff} from "@/drizzle/schema/staff-schema";
import {s3} from "@/lib/cloudflare/s3-client";
import {DeleteObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import {auth} from "@/lib/auth/auth";
import { headers } from "next/headers";
import {recentActivity} from "@/drizzle/schema/recent-activity-schema";
import {Staff} from "@/types/utils";
import { isNull, and, eq, desc, sql } from "drizzle-orm";
import {keyFromUrl} from "@/lib/utils";
import {createNotification, createTargetedNotification} from "@/lib/dal/user-notifications";
import {invitation, organization, user} from "@/drizzle/schema/auth-schema";
import {buildChanges, snapshot} from "@/lib/audit";

type QueryStaff = Staff
type MutateStaff = typeof staff.$inferInsert;
type NewActivity = typeof recentActivity.$inferInsert;

const STAFF_FIELDS = ["name", "gender", "email", "phone", "role", "position", "status", "isReceptionist"] as const

export const addStaffAction = async (data: Omit<MutateStaff, "id" | "organizationId" | "image" | "createdBy">, organizationId: string, userId: string, userName: string, isUser: boolean, image?: string | File | null) => {
    const headerList = await headers()

    const bucketName = process.env.CLOUDFLARE_PUBLIC_BUCKET_NAME!
    let commited = false;
    let fileUrl: string | null = null;
    let filePath: string | null = null;

    if (image && typeof image === "object") {
        const fileId = crypto.randomUUID()
        filePath = `${organizationId}/users/staff/${fileId}/${image.name}`
        fileUrl = `${process.env.CLOUDFLARE_PUBLIC_BUCKET_ENDPOINT}/${filePath}`
        const arrayBuffer = await image.arrayBuffer()
        const buffer = Buffer.from(arrayBuffer)

        try {
            await s3.send(
                new PutObjectCommand({
                    Bucket: bucketName,
                    Key: filePath,
                    Body: buffer,
                })
            )
        } catch (error) {
            console.error("Error uploading image:", error)
            throw error
        }
    }

    try {
        const [orgResults] = await db
            .select({ name: organization.name })
            .from(organization)
            .where(eq(organization.id, organizationId))

        if (!orgResults) throw new Error("No organization of that ID exists.")
        const orgName = orgResults.name

        await db.transaction(async (tx) => {
            const [row] = await tx
                .insert(staff)
                .values({
                    name: data.name,
                    gender: data.gender,
                    email: isUser ? data.email : null,
                    phone: data.phone,
                    role: data.role,
                    position: data.position,
                    status: data.status,
                    organizationId,
                    createdBy: userId,
                    image: fileUrl ? fileUrl : null,
                    isReceptionist: data.isReceptionist
                })
                .returning({ id: staff.id })

            if (!row) throw new Error("Failed to add staff")

            const newActivity: NewActivity = {
                organizationId,
                userId,
                userName,
                type: "staffCreated",
                title: `Added ${data.name} as organization ${data.role}`,
                metadata: {
                    entity: "staff",
                    entityId: row.id,
                    action: "create",
                    label: data.name,
                    after: snapshot(data as Record<string, unknown>, [...STAFF_FIELDS]),
                },
            }

            await tx
                .insert(recentActivity)
                .values(newActivity)

            await createNotification(tx, organizationId, {
                type: "staff",
                message: `${data.name} was added as organization ${data.role} by ${userName}`,
                href: "/team",
            }, userId)

            return row
        })
        commited = true

        if (isUser && data.email) {
            try {
                const result = await auth.api.createInvitation({
                    body: {
                        email: data.email,
                        role: data.role,
                        organizationId,
                    },
                    headers: headerList
                })

                if (!result.id) throw new Error("Failed to send invite")

                const [invitedUser] = await db
                    .select({ id: user.id })
                    .from(user)
                    .where(eq(user.email, data.email))
                    .limit(1)

                if (invitedUser) {
                    await createTargetedNotification(db, organizationId, {
                        type: "invitation",
                        message: `${userName} invited you to join ${orgName} as ${data.role}`,
                        href: `/profile?invitationId=${result.id}`,
                    }, invitedUser.id)
                }

            } catch (error) {
                console.error("Invite failed post-commit", error)
                throw new Error("STAFF_CREATED_INVITE_FAILED")
            }
        }
    } catch (error) {
        try {
            if (!commited && filePath) {
                await s3.send(
                    new DeleteObjectCommand({
                        Bucket: bucketName,
                        Key: filePath,
                    })
                )
            }
        } catch (cleanupErr) {
            console.error("Error sending invitation:", cleanupErr)
            throw error
        }
    }
}

export const getStaffAction = async (organizationId: string): Promise<QueryStaff[]> => {
    const latestInvitation = db
        .select({
            status: invitation.status,
            email: invitation.email,
            organizationId: invitation.organizationId,
            createdAt: invitation.createdAt,
        })
        .from(invitation)
        .where(
            and(
                eq(invitation.organizationId, staff.organizationId),
                eq(invitation.email, staff.email),
            ),
        )
        .orderBy(desc(invitation.createdAt))
        .limit(1)
        .as("latest_invitation")

    return db
        .select({
            id: staff.id,
            name: staff.name,
            createdAt: staff.createdAt,
            organizationId: staff.organizationId,
            email: staff.email,
            image: staff.image,
            updatedAt: staff.updatedAt,
            role: staff.role,
            phone: staff.phone,
            userId: staff.userId,
            gender: staff.gender,
            position: staff.position,
            isReceptionist: staff.isReceptionist,
            status: staff.status,
            createdBy: staff.createdBy,
            deletedAt: staff.deletedAt,
            invitationStatus: latestInvitation.status,
        })
        .from(staff)
        .leftJoinLateral(latestInvitation, sql`true`)
        .where(
            and(
                eq(staff.organizationId, organizationId),
                isNull(staff.deletedAt)
            )
        )
}

export const updateMemberAction = async (staffId: string, organizationId: string, data: Partial<Omit<MutateStaff, "id" | "organizationId" | "image" | "createdBy">>, userId: string, userName: string, image?: string | File | null) => {
    const bucketName = process.env.CLOUDFLARE_PUBLIC_BUCKET_NAME!

    const [existing] = await db
        .select()
        .from(staff)
        .where(and(
            eq(staff.id, staffId),
            eq(staff.organizationId, organizationId),
            isNull(staff.deletedAt),
        ))

    if (!existing) throw new Error("Staff not found")

    let newImageUrl: string | null | undefined = undefined
    let uploadedKey: string | null = null
    let oldKeyToDelete: string | null = null

    if (image instanceof File) {
        const fileId = crypto.randomUUID()
        uploadedKey = `${organizationId}/users/staff/${fileId}/${image.name}`
        newImageUrl = `${process.env.CLOUDFLARE_PUBLIC_BUCKET_ENDPOINT}/${uploadedKey}`
        const buffer = Buffer.from(await image.arrayBuffer())
        await s3.send(new PutObjectCommand({ Bucket: bucketName, Key: uploadedKey, Body: buffer }))

        if (existing.image) oldKeyToDelete = keyFromUrl(existing.image)
    } else if (image === null) {

        newImageUrl = null
        if (existing.image) oldKeyToDelete = keyFromUrl(existing.image)
    } else if (typeof image === "string") {
        newImageUrl = undefined
    }

    const updateData: Partial<MutateStaff> = { ...data }
    if (newImageUrl !== undefined) updateData.image = newImageUrl

    if (Object.keys(updateData).length === 0) {
        return existing
    }

    try {
        const result = await db.transaction(async (tx) => {
            const [row] = await tx
                .update(staff)
                .set(updateData)
                .where(and(
                    eq(staff.id, staffId),
                    eq(staff.organizationId, organizationId),
                    isNull(staff.deletedAt),
                ))
                .returning({ name: staff.name })

            if (!row) throw new Error("Failed to update staff")

            const newActivity: NewActivity = {
                organizationId,
                userId,
                userName,
                type: "staffUpdated",
                title: `Updated ${row.name}'s details`,
                metadata: {
                    entity: "staff",
                    entityId: staffId,
                    action: "update",
                    label: row.name,
                    changes: buildChanges(existing as Record<string, unknown>, updateData as Record<string, unknown>, [...STAFF_FIELDS]),
                },
            }
            await tx.insert(recentActivity).values(newActivity)

            await createNotification(tx, organizationId, {
                type: "staff",
                message: `${row.name}'s details were updated by ${userName}`,
                href: "/team",
            }, userId)

            return row
        })

        // after commit: delete the old image if it was replaced/removed
        if (oldKeyToDelete) {
            try {
                await s3.send(new DeleteObjectCommand({ Bucket: bucketName, Key: oldKeyToDelete }))
            } catch (err) {
                console.error("Failed to delete old staff image:", err)
            }
        }

        return result
    } catch (error) {
        // transaction failed → delete the newly-uploaded file so it's not orphaned
        if (uploadedKey) {
            try {
                await s3.send(new DeleteObjectCommand({ Bucket: bucketName, Key: uploadedKey }))
            } catch (cleanupErr) {
                console.error("Failed to clean up uploaded image:", cleanupErr)
            }
        }
        console.error("Error updating staff:", error)
        throw error
    }
}

export const deleteMemberAction = async (staffId: string, organizationId: string, userId: string, userName: string) => {
    const headerList = await headers()
    const bucketName = process.env.CLOUDFLARE_PUBLIC_BUCKET_NAME!

    const staffRow = await db.transaction(async (tx) => {
        const [row] = await tx
            .update(staff)
            .set({ deletedAt: new Date()})
            .where(
                and(
                    eq(staff.organizationId, organizationId),
                    eq(staff.id, staffId),
                    isNull(staff.deletedAt,)
                )
            )
            .returning()

        if (!row) throw new Error("Failed to delete staff")

        const newActivity: NewActivity = {
            organizationId,
            userId,
            userName,
            type: "staffDeleted",
            title: `Removed ${row.name} from the organization`,
            metadata: {
                entity: "staff",
                entityId: staffId,
                action: "delete",
                label: row.name,
                before: snapshot(row as Record<string, unknown>, [...STAFF_FIELDS]),
            },
        }
        await tx
            .insert(recentActivity)
            .values(newActivity)

        await createNotification(tx, organizationId, {
            type: "staff",
            message: `${row.name} removed from organization by ${userName}`,
            href: "/team",
        }, userId)

        return row
    })

    if (staffRow.userId) {
        try {
            await auth.api.removeMember({
                body: {
                    memberIdOrEmail: staffRow.email ?? staffRow.userId,
                    organizationId,
                },
                headers: headerList,
            })

            await auth.api.revokeUserSessions({
                body: { userId: staffRow.userId },
                headers: headerList,
            })
        } catch (error) {
            console.error("Staff soft-deleted but access revocation failed:", error)
            throw new Error("STAFF_DELETED_REVOKE_FAILED")
        }
    }

    if (staffRow.image) {
        const Key = keyFromUrl(staffRow.image)
        try {
            await s3.send(
                new DeleteObjectCommand({
                    Bucket: bucketName,
                    Key,
                })
            )
        } catch (error) {
            console.error("Staff soft-deleted but failed to remove image", error)
            throw new Error("STAFF_DELETED_IMAGE_REMOVAL_FAILED")
        }
    }

    return staffRow
};