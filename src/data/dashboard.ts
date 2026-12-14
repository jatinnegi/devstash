// Dashboard reads. Backed by mock data until the database is wired up.
import {
  collections,
  itemTypes,
  items,
  type MockCollection,
  type MockItem,
} from "@/lib/mock-data";
import type {
  DashboardCollection,
  DashboardData,
  DashboardItem,
  DashboardItemType,
} from "@/types/dashboard";

const RECENT_COLLECTIONS_LIMIT = 6;
const RECENT_ITEMS_LIMIT = 10;

function findType(typeId: string): DashboardItemType | null {
  const type = itemTypes.find((t) => t.id === typeId);
  return type ? { id: type.id, name: type.name, icon: type.icon, color: type.color } : null;
}

function toDashboardCollection(collection: MockCollection): DashboardCollection {
  const types = collection.typeIds
    .map(findType)
    .filter((t): t is DashboardItemType => t !== null);

  return {
    id: collection.id,
    name: collection.name,
    description: collection.description,
    isFavorite: collection.isFavorite,
    itemCount: collection.itemCount,
    // typeIds are ordered by item count; fall back to the default type when empty.
    dominantType: types[0] ?? findType(collection.defaultTypeId),
    types,
  };
}

function toDashboardItem(item: MockItem): DashboardItem {
  return {
    id: item.id,
    title: item.title,
    description: item.description,
    isFavorite: item.isFavorite,
    isPinned: item.isPinned,
    tags: item.tags,
    createdAt: item.createdAt,
    itemType: findType(item.itemTypeId),
  };
}

function byLastUsedDesc(a: MockItem, b: MockItem): number {
  if (a.lastUsedAt === b.lastUsedAt) return b.createdAt.localeCompare(a.createdAt);
  if (!a.lastUsedAt) return 1;
  if (!b.lastUsedAt) return -1;
  return b.lastUsedAt.localeCompare(a.lastUsedAt);
}

export function getDashboardData(): DashboardData {
  const recentCollections = [...collections]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, RECENT_COLLECTIONS_LIMIT)
    .map(toDashboardCollection);

  return {
    stats: {
      items: itemTypes.reduce((sum, type) => sum + type.itemCount, 0),
      collections: collections.length,
      favoriteItems: items.filter((i) => i.isFavorite).length,
      favoriteCollections: collections.filter((c) => c.isFavorite).length,
    },
    recentCollections,
    pinnedItems: items.filter((i) => i.isPinned).map(toDashboardItem),
    recentItems: [...items].sort(byLastUsedDesc).slice(0, RECENT_ITEMS_LIMIT).map(toDashboardItem),
  };
}
