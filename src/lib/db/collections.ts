import "server-only";

import { prisma } from "@/lib/db";
import type { DashboardCollection, DashboardItemType } from "@/types/dashboard";
import type { SidebarCollection, SidebarCollections } from "@/types/sidebar";

const RECENT_COLLECTIONS_LIMIT = 6;
const SIDEBAR_RECENT_COLLECTIONS_LIMIT = 5;

const ITEM_TYPE_SELECT = { id: true, name: true, icon: true, color: true } as const;

export interface CollectionStats {
  collections: number;
  favoriteCollections: number;
}

// Distinct item types in a collection, ordered by item count (most-used first).
function rankTypesByUsage(types: DashboardItemType[]): DashboardItemType[] {
  const counts = new Map<string, { type: DashboardItemType; count: number }>();
  for (const type of types) {
    const entry = counts.get(type.id);
    if (entry) entry.count += 1;
    else counts.set(type.id, { type, count: 1 });
  }
  return [...counts.values()]
    .sort((a, b) => b.count - a.count || a.type.name.localeCompare(b.type.name))
    .map((entry) => entry.type);
}

export async function getRecentCollections(
  userId: string,
  limit = RECENT_COLLECTIONS_LIMIT,
): Promise<DashboardCollection[]> {
  const collections = await prisma.collection.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    take: limit,
    select: {
      id: true,
      name: true,
      description: true,
      isFavorite: true,
      defaultType: { select: ITEM_TYPE_SELECT },
      items: { select: { item: { select: { itemType: { select: ITEM_TYPE_SELECT } } } } },
    },
  });

  return collections.map((collection) => {
    const types = rankTypesByUsage(collection.items.map(({ item }) => item.itemType));
    return {
      id: collection.id,
      name: collection.name,
      description: collection.description ?? "",
      isFavorite: collection.isFavorite,
      itemCount: collection.items.length,
      // Empty collections fall back to their default type.
      dominantType: types[0] ?? collection.defaultType,
      types,
    };
  });
}

// Favorite collections (all) and the most recently updated non-favorite ones.
export async function getSidebarCollections(
  userId: string,
  recentLimit = SIDEBAR_RECENT_COLLECTIONS_LIMIT,
): Promise<SidebarCollections> {
  const select = {
    id: true,
    name: true,
    defaultType: { select: ITEM_TYPE_SELECT },
    items: { select: { item: { select: { itemType: { select: ITEM_TYPE_SELECT } } } } },
  } as const;

  const [favorites, recent] = await Promise.all([
    prisma.collection.findMany({
      where: { userId, isFavorite: true },
      orderBy: { updatedAt: "desc" },
      select,
    }),
    prisma.collection.findMany({
      where: { userId, isFavorite: false },
      orderBy: { updatedAt: "desc" },
      take: recentLimit,
      select,
    }),
  ]);

  const toSidebarCollection = (collection: (typeof favorites)[number]): SidebarCollection => {
    const [dominantType] = rankTypesByUsage(collection.items.map(({ item }) => item.itemType));
    return {
      id: collection.id,
      name: collection.name,
      itemCount: collection.items.length,
      color: (dominantType ?? collection.defaultType)?.color ?? null,
    };
  };

  return {
    favorites: favorites.map(toSidebarCollection),
    recent: recent.map(toSidebarCollection),
  };
}

export async function getCollectionStats(userId: string): Promise<CollectionStats> {
  const [collections, favoriteCollections] = await Promise.all([
    prisma.collection.count({ where: { userId } }),
    prisma.collection.count({ where: { userId, isFavorite: true } }),
  ]);
  return { collections, favoriteCollections };
}
