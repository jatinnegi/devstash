import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import type { DashboardItemType } from "@/types/dashboard";

export const ITEM_TYPE_SELECT = { id: true, name: true, icon: true, color: true } as const;

interface TypeCountRow {
  collectionId: string;
  itemTypeId: string;
  count: number;
}

// Item counts per type for the given collections, grouped in the database so
// no item rows are loaded.
function getTypeCounts(userId: string, collectionIds: string[]) {
  return prisma.$queryRaw<TypeCountRow[]>`
    SELECT ic."collectionId", i."itemTypeId", COUNT(*)::int AS "count"
    FROM "ItemCollection" ic
    JOIN "Item" i ON i."id" = ic."itemId"
    WHERE i."userId" = ${userId}
      AND ic."collectionId" IN (${Prisma.join(collectionIds)})
    GROUP BY ic."collectionId", i."itemTypeId"
  `;
}

// System types plus the user's own types.
function getVisibleItemTypes(userId: string) {
  return prisma.itemType.findMany({
    where: { OR: [{ isSystem: true, userId: null }, { userId }] },
    select: ITEM_TYPE_SELECT,
  });
}

// Distinct item types per collection, ordered by item count (most-used first,
// then by name). Collections without items are absent from the map.
export async function getCollectionTypes(
  userId: string,
  collectionIds: string[],
): Promise<Map<string, DashboardItemType[]>> {
  if (collectionIds.length === 0) return new Map();

  const [rows, itemTypes] = await Promise.all([
    getTypeCounts(userId, collectionIds),
    getVisibleItemTypes(userId),
  ]);
  const typesById = new Map(itemTypes.map((type) => [type.id, type]));

  const ranked = new Map<string, { type: DashboardItemType; count: number }[]>();
  for (const { collectionId, itemTypeId, count } of rows) {
    const type = typesById.get(itemTypeId);
    if (!type) continue;
    const entries = ranked.get(collectionId) ?? [];
    entries.push({ type, count });
    ranked.set(collectionId, entries);
  }

  return new Map(
    [...ranked].map(([collectionId, entries]) => [
      collectionId,
      entries
        .sort((a, b) => b.count - a.count || a.type.name.localeCompare(b.type.name))
        .map((entry) => entry.type),
    ]),
  );
}

// Most-used type; empty collections fall back to their default type.
export function getDominantType(
  types: DashboardItemType[],
  defaultType: DashboardItemType | null,
): DashboardItemType | null {
  return types[0] ?? defaultType;
}
