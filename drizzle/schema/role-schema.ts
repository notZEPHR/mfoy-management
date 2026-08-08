import {index, jsonb, pgTable, text, timestamp, unique, uuid} from "drizzle-orm/pg-core";
import {organization} from "@/drizzle/schema/auth-schema";
import {relations} from "drizzle-orm";
import type {RolePermissions} from "@/lib/permissions/catalog";

// Per-organization role definition. For Level B there are exactly three rows per
// org (owner/admin/member), seeded and never created or deleted by users; the
// owner only edits each role's `permissions`. `slug` matches the string stored in
// better-auth's `member.role`, so a member resolves to its permissions by name.
export const role = pgTable("role", {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: text("organization_id")
        .notNull()
        .references(() => organization.id, {onDelete: "cascade"}),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    description: text("description"),
    // resource -> allowed actions. Owner is treated as full access in code and its
    // stored map is authoritative only as a display/fallback.
    permissions: jsonb("permissions").$type<RolePermissions>().notNull().default({}),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
    unique("role_org_slug_unique").on(table.organizationId, table.slug),
    index("role_org_idx").on(table.organizationId),
])

export const roleRelations = relations(role, ({one}) => ({
    organization: one(organization, {
        fields: [role.organizationId],
        references: [organization.id],
    }),
}))
