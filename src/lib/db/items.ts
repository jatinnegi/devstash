import "server-only";

import { cache } from "react";

import { prisma } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import { getItemTypeSortIndex, isProItemType } from "@/lib/item-types";
import { ITEMS_PER_PAGE, loadPage, type PaginatedResult } from "@/lib/pagination";
import type { UpdateItemData } from "@/lib/validations/items";
import type { DashboardItem } from "@/types/dashboard";
import type { ItemDetail, ItemKind, ItemTypeDetails } from "@/types/items";
import type { SidebarItemType } from "@/types/sidebar";

const DASHBOARD_RECENT_ITEMS_LIMIT = 10;
// The Neon adapter opens a WebSocket per transaction, which can take several seconds.
const TRANSACTION_OPTIONS = { maxWait: 10_000, timeout: 20_000 };

// The uploaded file of a file or image item. `fileUrl` is its key in R2.
export interface ItemFileData {
  fileUrl: string;
  fileName: string;
  fileSize: number;
}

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
  fileName: true,
  fileSize: true,
  itemType: { select: { id: true, name: true, icon: true, color: true } },
  tags: { select: { name: true }, orderBy: { name: "asc" } },
} satisfies Prisma.ItemSelect;

const ITEM_DETAIL_SELECT = {
  ...DASHBOARD_ITEM_SELECT,
  contentType: true,
  content: true,
  language: true,
  url: true,
  updatedAt: true,
  itemType: { select: { id: true, name: true, slug: true, icon: true, color: true } },
  collections: {
    select: { collection: { select: { id: true, name: true } } },
    orderBy: { collection: { name: "asc" } },
  },
} satisfies Prisma.ItemSelect;

type DashboardItemRow = Prisma.ItemGetPayload<{ select: typeof DASHBOARD_ITEM_SELECT }>;
type ItemDetailRow = Prisma.ItemGetPayload<{ select: typeof ITEM_DETAIL_SELECT }>;

function toDashboardItem(item: DashboardItemRow): DashboardItem {
  return {
    id: item.id,
    title: item.title,
    description: item.description ?? "",
    isFavorite: item.isFavorite,
    isPinned: item.isPinned,
    tags: item.tags.map((tag) => tag.name),
    createdAt: item.createdAt.toISOString(),
    fileName: item.fileName,
    fileSize: item.fileSize,
    itemType: item.itemType,
  };
}

function toItemDetail(item: ItemDetailRow): ItemDetail {
  return {
    ...toDashboardItem(item),
    itemType: item.itemType,
    contentType: item.contentType,
    content: item.content,
    language: item.language,
    url: item.url,
    updatedAt: item.updatedAt.toISOString(),
    collections: item.collections.map(({ collection }) => collection),
  };
}

function isNotFoundError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025";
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
  limit = DASHBOARD_RECENT_ITEMS_LIMIT,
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

// All of them, newest first.
export async function getFavoriteItems(userId: string): Promise<DashboardItem[]> {
  const items = await prisma.item.findMany({
    where: { userId, isFavorite: true },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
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

// One page of items, pinned first, then newest.
async function getItemsPage(
  where: Prisma.ItemWhereInput & { userId: string },
  page: number,
): Promise<PaginatedResult<DashboardItem>> {
  return loadPage(
    page,
    ITEMS_PER_PAGE,
    () => prisma.item.count({ where }),
    async (range) => {
      const items = await prisma.item.findMany({
        where,
        // The ID keeps the order of equal dates the same on every page.
        orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }, { id: "desc" }],
        ...range,
        select: DASHBOARD_ITEM_SELECT,
      });
      return items.map(toDashboardItem);
    },
  );
}

export async function getItemsByType(
  userId: string,
  itemTypeId: string,
  page: number,
): Promise<PaginatedResult<DashboardItem>> {
  return getItemsPage({ userId, itemTypeId }, page);
}

export async function getItemsByCollection(
  userId: string,
  collectionId: string,
  page: number,
): Promise<PaginatedResult<DashboardItem>> {
  return getItemsPage({ userId, collections: { some: { collectionId } } }, page);
}

// Everything the item drawer shows; null if the item doesn't exist or belongs to someone else.
export async function getItemById(userId: string, itemId: string): Promise<ItemDetail | null> {
  const item = await prisma.item.findFirst({
    where: { id: itemId, userId },
    select: ITEM_DETAIL_SELECT,
  });
  return item && toItemDetail(item);
}

// Null if the item doesn't exist or belongs to someone else.
export async function getItemKind(userId: string, itemId: string): Promise<ItemKind | null> {
  const item = await prisma.item.findFirst({
    where: { id: itemId, userId },
    select: { contentType: true, itemType: { select: { name: true } } },
  });
  return item && { contentType: item.contentType, typeName: item.itemType.name };
}

// Where the item's file is stored; null if there is none, or the item belongs to someone else.
export async function getItemFile(
  userId: string,
  itemId: string,
): Promise<{ key: string; fileName: string } | null> {
  const item = await prisma.item.findFirst({
    where: { id: itemId, userId },
    select: { fileUrl: true, fileName: true },
  });
  return item?.fileUrl ? { key: item.fileUrl, fileName: item.fileName ?? "download" } : null;
}

export async function isFileSaved(userId: string, key: string): Promise<boolean> {
  const item = await prisma.item.findFirst({
    where: { userId, fileUrl: key },
    select: { id: true },
  });
  return item !== null;
}

// Links the item to the user's tags with these names, creating the missing ones.
function connectTags(userId: string, names: string[]) {
  return names.map((name) => ({
    where: { userId_name: { userId, name } },
    create: { userId, name },
  }));
}

// Rows that add the item to these collections. Existing ones are skipped, which keeps `addedAt`.
function addToCollections(collectionIds: string[]) {
  return {
    createMany: {
      data: collectionIds.map((collectionId) => ({ collectionId })),
      skipDuplicates: true,
    },
  };
}

// Creates an item of a system type. The caller checks that the collections belong to the user.
export async function createItem(
  userId: string,
  { contentType, typeName }: ItemKind,
  { tags, collectionIds, ...fields }: UpdateItemData & Partial<ItemFileData>,
): Promise<ItemDetail> {
  const itemType = await prisma.itemType.findFirstOrThrow({
    where: { name: typeName, isSystem: true },
    select: { id: true },
  });
  const create = prisma.item.create({
    data: {
      ...fields,
      contentType,
      userId,
      itemTypeId: itemType.id,
      tags: { connectOrCreate: connectTags(userId, tags) },
      collections: collectionIds && addToCollections(collectionIds),
    },
    select: ITEM_DETAIL_SELECT,
  });
  // In a transaction for its time limits, as in `updateItem`.
  const [item] = await prisma.$transaction([create], TRANSACTION_OPTIONS);
  return toItemDetail(item);
}

// Saves the given fields (undefined ones stay unchanged) and replaces all tags.
// The caller checks that the collections belong to the user.
// Null if the item doesn't exist or belongs to someone else.
export async function updateItem(
  userId: string,
  itemId: string,
  { tags, collectionIds, ...fields }: UpdateItemData,
): Promise<ItemDetail | null> {
  const update = prisma.item.update({
    where: { id: itemId, userId },
    data: {
      ...fields,
      tags: {
        set: [],
        connectOrCreate: connectTags(userId, tags),
      },
      collections: collectionIds && {
        deleteMany: { collectionId: { notIn: collectionIds } },
        ...addToCollections(collectionIds),
      },
    },
    select: ITEM_DETAIL_SELECT,
  });

  try {
    // One query, but its tag writes need a transaction, and only `$transaction` can extend
    // Prisma's default time limits.
    const [item] = await prisma.$transaction([update], TRANSACTION_OPTIONS);
    return toItemDetail(item);
  } catch (error) {
    if (isNotFoundError(error)) {
      return null;
    }
    throw error;
  }
}

// Raw SQL, because Prisma would also set `updatedAt`, which the pinned items are sorted by.
// False if the item doesn't exist or belongs to someone else.
export async function setItemFavorite(
  userId: string,
  itemId: string,
  isFavorite: boolean,
): Promise<boolean> {
  const count = await prisma.$executeRaw`
    UPDATE "Item" SET "isFavorite" = ${isFavorite}
    WHERE "id" = ${itemId} AND "userId" = ${userId}
  `;
  return count > 0;
}

// Raw SQL for the same reason as `setItemFavorite`.
// False if the item doesn't exist or belongs to someone else.
export async function setItemPinned(
  userId: string,
  itemId: string,
  isPinned: boolean,
): Promise<boolean> {
  const count = await prisma.$executeRaw`
    UPDATE "Item" SET "isPinned" = ${isPinned}
    WHERE "id" = ${itemId} AND "userId" = ${userId}
  `;
  return count > 0;
}

// Returns the key of the deleted item's file, which is still in R2.
// Null if the item doesn't exist or belongs to someone else.
export async function deleteItem(
  userId: string,
  itemId: string,
): Promise<{ fileKey: string | null } | null> {
  try {
    const item = await prisma.item.delete({
      where: { id: itemId, userId },
      select: { fileUrl: true },
    });
    return { fileKey: item.fileUrl };
  } catch (error) {
    if (isNotFoundError(error)) {
      return null;
    }
    throw error;
  }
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
