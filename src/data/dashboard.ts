// Dashboard item reads. Backed by mock data until items are wired up to the database.
import { itemTypes, items, type MockItem } from "@/lib/mock-data";
import type { DashboardItem, DashboardItemData, DashboardItemType } from "@/types/dashboard";

const RECENT_ITEMS_LIMIT = 10;

function findType(typeId: string): DashboardItemType | null {
  const type = itemTypes.find((t) => t.id === typeId);
  return type ? { id: type.id, name: type.name, icon: type.icon, color: type.color } : null;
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

export function getDashboardItemData(): DashboardItemData {
  return {
    stats: {
      items: itemTypes.reduce((sum, type) => sum + type.itemCount, 0),
      favoriteItems: items.filter((i) => i.isFavorite).length,
    },
    pinnedItems: items.filter((i) => i.isPinned).map(toDashboardItem),
    recentItems: [...items].sort(byLastUsedDesc).slice(0, RECENT_ITEMS_LIMIT).map(toDashboardItem),
  };
}
