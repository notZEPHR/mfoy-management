/**
 * One-time backfill: recompute every inventory item's attributesKey to include
 * the item name, matching the updated buildAttributesKey. Run once after
 * deploying that change so existing items dedupe by name + attributes exactly
 * like newly created ones do.
 *
 * New keys carry a "name=" prefix that the old attribute-only keys never had, so
 * a new key can never collide with an un-recomputed old key. Adding the name only
 * makes keys more unique, so the recompute cannot create a duplicate that the
 * (org, type, attributesKey) index would reject.
 *
 * Run:
 *   pnpm db:recompute-attrs
 *   (pnpm dlx tsx --env-file=.env scripts/recompute-attributes-keys.ts)
 *
 * Safe to run more than once: it only writes rows whose key actually changes.
 */

import "dotenv/config"
import { eq } from "drizzle-orm"
import { db } from "@/drizzle"
import { inventoryItem } from "@/drizzle/schema/inventory-item-schema"
import { productType } from "@/drizzle/schema/product-type-schema"
import { buildAttributesKey } from "@/lib/utils"

async function main() {
    const [items, types] = await Promise.all([
        db
            .select({
                id: inventoryItem.id,
                typeId: inventoryItem.typeId,
                name: inventoryItem.name,
                attributes: inventoryItem.attributes,
                attributesKey: inventoryItem.attributesKey,
            })
            .from(inventoryItem),
        db.select({ id: productType.id, attributes: productType.attributes }).from(productType),
    ])

    const defsByType = new Map(types.map((type) => [type.id, type.attributes]))

    let changed = 0
    for (const item of items) {
        const defs = item.typeId ? defsByType.get(item.typeId) ?? [] : []
        const nextKey = buildAttributesKey(defs, item.attributes, item.name)
        if (nextKey === item.attributesKey) continue

        await db.update(inventoryItem).set({ attributesKey: nextKey }).where(eq(inventoryItem.id, item.id))
        changed++
    }

    console.log(`Recomputed attributesKey for ${changed} of ${items.length} inventory item(s).`)
    process.exit(0)
}

main().catch((error) => {
    console.error("Failed to recompute attributesKey:", error)
    process.exit(1)
})
