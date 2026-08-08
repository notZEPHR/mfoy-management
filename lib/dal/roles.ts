import {db} from "@/drizzle";
import {role} from "@/drizzle/schema/role-schema";
import {and, eq, isNull} from "drizzle-orm";
import {member, user} from "@/drizzle/schema/auth-schema";
import {staff} from "@/drizzle/schema/staff-schema";
import {SYSTEM_ROLE_META, baselineFor} from "@/lib/permissions/presets";
import {sanitizePermissions, type RolePermissions, type RoleSlug} from "@/lib/permissions/catalog";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]
type Executor = typeof db | Tx

/**
 * Seeds the three system roles (owner/admin/member) for an organization with the
 * baseline presets that mirror the app's current access. Idempotent: existing
 * rows are left untouched, so re-running never overwrites an owner's edits.
 */
export const seedRolesForOrg = async (organizationId: string, executor: Executor = db) => {
    const rows = SYSTEM_ROLE_META.map((m) => ({
        organizationId,
        slug: m.slug,
        name: m.name,
        description: m.description,
        permissions: baselineFor(m.slug),
    }))

    await executor
        .insert(role)
        .values(rows)
        .onConflictDoNothing({ target: [role.organizationId, role.slug] })
}

/** All role rows for an organization. */
export const getRolesForOrg = async (organizationId: string) =>
    db.select().from(role).where(eq(role.organizationId, organizationId))

/** The stored grant map for one role slug in an org, or null if not seeded yet. */
export const getRolePermissions = async (
    organizationId: string,
    slug: RoleSlug,
): Promise<RolePermissions | null> => {
    const [row] = await db
        .select({ permissions: role.permissions })
        .from(role)
        .where(and(eq(role.organizationId, organizationId), eq(role.slug, slug)))
        .limit(1)
    return row ? sanitizePermissions(row.permissions) : null
}

/** Overwrites a role's permission map (sanitized). Owner is never edited here. */
export const updateRolePermissions = async (
    organizationId: string,
    slug: RoleSlug,
    permissions: RolePermissions,
): Promise<RolePermissions> => {
    const clean = sanitizePermissions(permissions)
    await db
        .update(role)
        .set({ permissions: clean, updatedAt: new Date() })
        .where(and(eq(role.organizationId, organizationId), eq(role.slug, slug)))
    return clean
}

/**
 * Everyone in the org with their role, for the Roles page member lists. Uses the
 * better-auth `member` table (includes the owner and admins, not just staff),
 * enriched with the staff photo when there is one.
 */
export const getRoleMembers = async (organizationId: string) => {
    return db
        .select({
            id: member.id,
            userId: member.userId,
            name: user.name,
            image: staff.image,
            role: member.role,
        })
        .from(member)
        .innerJoin(user, eq(user.id, member.userId))
        .leftJoin(
            staff,
            and(
                eq(staff.userId, member.userId),
                eq(staff.organizationId, organizationId),
                isNull(staff.deletedAt),
            ),
        )
        .where(eq(member.organizationId, organizationId))
}
