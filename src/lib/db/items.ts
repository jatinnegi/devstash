import "server-only";

import { cache } from "react";

import { prisma } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { getItemTypeSortIndex, isProItemType } from "@/lib/item-types";
import type { DashboardItem } from "@/types/dashboard";
import type { ItemTypeDetails } from "@/types/items";
import type { SidebarItemType } from "@/types/sidebar";

const RECENT_ITEMS_LIMIT = 10;

export interface ItemStats {
  items: number;
  favoriteItems: number;
}

const DASHBOARD_ITEM_SELECT = {
  id: true,
  title: true,
  description: true,
  isFavorite: true,
  isPinned: true,
  createdAt: true,
  itemType: { select: { id: true, name: true, icon: true, color: true } },
  tags: { select: { name: true }, orderBy: { name: "asc" } },
} satisfies Prisma.ItemSelect;

type DashboardItemRow = Prisma.ItemGetPayload<{ select: typeof DASHBOARD_ITEM_SELECT }>;

function toDashboardItem(item: DashboardItemRow): DashboardItem {
  return {
    id: item.id,
    title: item.title,
    description: item.description ?? "",
    isFavorite: item.isFavorite,
    isPinned: item.isPinned,
    tags: item.tags.map((tag) => tag.name),
    createdAt: item.createdAt.toISOString(),
    itemType: item.itemType,
  };
}

export async function getPinnedItems(userId: string): Promise<DashboardItem[]> {
  const items = await prisma.item.findMany({
    where: { userId, isPinned: true },
    orderBy: { updatedAt: "desc" },
    select: DASHBOARD_ITEM_SELECT,
  });
  return items.map(toDashboardItem);
}

export async function getRecentItems(
  userId: string,
  limit = RECENT_ITEMS_LIMIT,
): Promise<DashboardItem[]> {
  const items = await prisma.item.findMany({
    where: { userId },
    // Recently used first; never-used items follow, newest first.
    orderBy: [{ lastUsedAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
    take: limit,
    select: DASHBOARD_ITEM_SELECT,
  });
  return items.map(toDashboardItem);
}

// A system type or one of the user's own types; null if the slug is unknown.
// Cached per request because the page and its metadata both need it.
export const getItemTypeBySlug = cache(
  async (userId: string, slug: string): Promise<ItemTypeDetails | null> =>
    prisma.itemType.findFirst({
      where: { slug, OR: [{ isSystem: true }, { userId }] },
      // The system type wins if a custom type has the same slug.
      orderBy: { isSystem: "desc" },
      select: { id: true, name: true, slug: true, icon: true, color: true },
    }),
);

export async function getItemsByType(
  userId: string,
  itemTypeId: string,
): Promise<DashboardItem[]> {
  const items = await prisma.item.findMany({
    where: { userId, itemTypeId },
    orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
    select: DASHBOARD_ITEM_SELECT,
  });
  return items.map(toDashboardItem);
}

// Item types available to the user (system types + their own), each with the
// user's item count, in sidebar order.
export async function getItemTypesWithCounts(userId: string): Promise<SidebarItemType[]> {
  const types = await prisma.itemType.findMany({
    where: { OR: [{ isSystem: true }, { userId }] },
    select: {
      id: true,
      name: true,
      slug: true,
      icon: true,
      color: true,
      isSystem: true,
      _count: { select: { items: { where: { userId } } } },
    },
  });

  return types
    .map(({ _count, isSystem, ...type }) => ({
      ...type,
      itemCount: _count.items,
      isPro: isProItemType({ name: type.name, isSystem }),
    }))
    .sort(
      (a, b) =>
        getItemTypeSortIndex(a.name) - getItemTypeSortIndex(b.name) ||
        a.name.localeCompare(b.name),
    );
}

export async function getItemStats(userId: string): Promise<ItemStats> {
  const [items, favoriteItems] = await Promise.all([
    prisma.item.count({ where: { userId } }),
    prisma.item.count({ where: { userId, isFavorite: true } }),
  ]);
  return { items, favoriteItems };
}
