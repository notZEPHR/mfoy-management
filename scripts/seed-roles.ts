/**
 * One-time backfill: give every existing organization its three system roles
 * (owner/admin/member) seeded with the BASELINE presets that reproduce the app's
 * current access. This makes the permissions rollout a no-op — nobody gains or
 * loses access at cutover.
 *
 * Run:
 *   pnpm db:seed-roles
 *   (pnpm dlx tsx --env-file=.env scripts/seed-roles.ts)
 *
 * Safe to run more than once: seeding is idempotent (ON CONFLICT DO NOTHING), so
 * a re-run never overwrites permissions an owner has since edited.
 */

import "dotenv/config"
import {eq, sql} from "drizzle-orm"
import {db} from "@/drizzle"
import {organization, member} from "@/drizzle/schema/auth-schema"
import {role} from "@/drizzle/schema/role-schema"
import {seedRolesForOrg} from "@/lib/dal/roles"

const countRoles = async (organizationId: string) => {
    const [row] = await db
        .select({ n: sql<number>`count(*)::int` })
        .from(role)
        .where(eq(role.organizationId, organizationId))
    return Number(row?.n ?? 0)
}

const KNOWN = new Set(["owner", "admin", "member"])

async function main() {
    // Pre-flight: every value in member.role must map to a seeded slug, or a
    // member would resolve to no permissions after cutover. Report, don't guess.
    const roleRows = await db.selectDistinct({ role: member.role }).from(member)
    const unknown = new Set<string>()
    for (const { role } of roleRows) {
        for (const token of (role ?? "").split(",").map((t) => t.trim()).filter(Boolean)) {
            if (!KNOWN.has(token)) unknown.add(token)
        }
    }
    if (unknown.size > 0) {
        console.warn(`⚠ Found member roles with no matching system role: ${[...unknown].join(", ")}`)
        console.warn("  These members would have no permissions until reassigned. Review before enforcing.")
    }

    const orgs = await db.select({ id: organization.id, name: organization.name }).from(organization)
    console.log(`Seeding roles for ${orgs.length} organization(s)…`)

    let seeded = 0
    for (const org of orgs) {
        const before = await countRoles(org.id)
        await seedRolesForOrg(org.id)
        const after = await countRoles(org.id)

        const added = after - before
        seeded += added
        console.log(`  ${org.name}: ${added} role(s) added (${after} total)`)
    }

    console.log(`✓ Done. ${seeded} role row(s) created.`)
    process.exit(0)
}

main().catch((err) => {
    console.error("Seed failed:", err)
    process.exit(1)
})
