import "server-only";

import { cache } from "react";

import { prisma } from "@/lib/db";
import { getCollectionTypes, getDominantType, ITEM_TYPE_SELECT } from "@/lib/db/collection-types";
import {
  COLLECTIONS_PER_PAGE,
  loadPage,
  type PageRange,
  type PaginatedResult,
} from "@/lib/pagination";
import type { CreateCollectionData, UpdateCollectionData } from "@/lib/validations/collections";
import type {
  CollectionDetails,
  CollectionOption,
  CollectionSummary,
  FavoriteCollection,
} from "@/types/collections";
import type { DashboardCollection } from "@/types/dashboard";
import type { SidebarCollection, SidebarCollections } from "@/types/sidebar";

const DASHBOARD_COLLECTIONS_LIMIT = 6;
const SIDEBAR_RECENT_COLLECTIONS_LIMIT = 5;

const SIDEBAR_COLLECTION_SELECT = {
  id: true,
  name: true,
  defaultType: { select: ITEM_TYPE_SELECT },
  _count: { select: { items: true } },
} as const;

export interface CollectionStats {
  collections: number;
  favoriteCollections: number;
}

// The user's collections with the data for their cards, most recently updated first.
async function getCollectionCards(
  userId: string,
  range: PageRange,
): Promise<DashboardCollection[]> {
  const collections = await prisma.collection.findMany({
    where: { userId },
    // The ID keeps the order of equal dates the same on every page.
    orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
    ...range,
    select: {
      id: true,
      name: true,
      description: true,
      isFavorite: true,
      defaultType: { select: ITEM_TYPE_SELECT },
      _count: { select: { items: true } },
    },
  });
  const typesByCollection = await getCollectionTypes(
    userId,
    collections.map((collection) => collection.id),
  );

  return collections.map((collection) => {
    const types = typesByCollection.get(collection.id) ?? [];
    return {
      id: collection.id,
      name: collection.name,
      description: collection.description ?? "",
      isFavorite: collection.isFavorite,
      itemCount: collection._count.items,
      dominantType: getDominantType(types, collection.defaultType),
      types,
    };
  });
}

export async function getRecentCollections(
  userId: string,
  limit = DASHBOARD_COLLECTIONS_LIMIT,
): Promise<DashboardCollection[]> {
  return getCollectionCards(userId, { skip: 0, take: limit });
}

export async function getCollectionsPage(
  userId: string,
  page: number,
): Promise<PaginatedResult<DashboardCollection>> {
  return loadPage(
    page,
    COLLECTIONS_PER_PAGE,
    () => prisma.collection.count({ where: { userId } }),
    (range) => getCollectionCards(userId, range),
  );
}

// Null if the collection doesn't exist or belongs to another user.
// Cached per request because the page and its metadata both need it.
export const getCollectionById = cache(
  async (userId: string, collectionId: string): Promise<CollectionDetails | null> =>
    prisma.collection.findFirst({
      where: { id: collectionId, userId },
      select: { id: true, name: true, description: true, isFavorite: true },
    }),
);

// All of them, newest first.
export async function getFavoriteCollections(userId: string): Promise<FavoriteCollection[]> {
  const collections = await prisma.collection.findMany({
    where: { userId, isFavorite: true },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: { id: true, name: true, createdAt: true },
  });
  return collections.map(({ createdAt, ...collection }) => ({
    ...collection,
    createdAt: createdAt.toISOString(),
  }));
}

// Favorite collections (all) and the most recently updated non-favorite ones.
export async function getSidebarCollections(
  userId: string,
  recentLimit = SIDEBAR_RECENT_COLLECTIONS_LIMIT,
): Promise<SidebarCollections> {
  const [favorites, recent] = await Promise.all([
    prisma.collection.findMany({
      where: { userId, isFavorite: true },
      orderBy: { updatedAt: "desc" },
      select: SIDEBAR_COLLECTION_SELECT,
    }),
    prisma.collection.findMany({
      where: { userId, isFavorite: false },
      orderBy: { updatedAt: "desc" },
      take: recentLimit,
      select: SIDEBAR_COLLECTION_SELECT,
    }),
  ]);
  const typesByCollection = await getCollectionTypes(
    userId,
    [...favorites, ...recent].map((collection) => collection.id),
  );

  const toSidebarCollection = (collection: (typeof favorites)[number]): SidebarCollection => {
    const types = typesByCollection.get(collection.id) ?? [];
    return {
      id: collection.id,
      name: collection.name,
      itemCount: collection._count.items,
      color: getDominantType(types, collection.defaultType)?.color ?? null,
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

// All of the user's collections by name, for choosing which ones an item is in and for the search.
export async function getCollectionOptions(userId: string): Promise<CollectionOption[]> {
  const collections = await prisma.collection.findMany({
    where: { userId },
    orderBy: { name: "asc" },
    select: { id: true, name: true, _count: { select: { items: true } } },
  });
  return collections.map(({ id, name, _count }) => ({ id, name, itemCount: _count.items }));
}

// Whether all of these collections (without duplicates) exist and belong to the user.
export async function ownsCollections(userId: string, collectionIds: string[]): Promise<boolean> {
  if (collectionIds.length === 0) {
    return true;
  }
  const count = await prisma.collection.count({ where: { userId, id: { in: collectionIds } } });
  return count === collectionIds.length;
}

export async function createCollection(
  userId: string,
  { name, description }: CreateCollectionData,
): Promise<CollectionSummary> {
  return prisma.collection.create({
    data: { name, description, userId },
    select: { id: true, name: true },
  });
}

// Null if the collection doesn't exist or belongs to another user.
export async function updateCollection(
  userId: string,
  collectionId: string,
  { name, description }: UpdateCollectionData,
): Promise<CollectionSummary | null> {
  const collections = await prisma.collection.updateManyAndReturn({
    where: { id: collectionId, userId },
    data: { name, description },
    select: { id: true, name: true },
  });
  return collections[0] ?? null;
}

// Raw SQL, because Prisma would also set `updatedAt`, which collections are sorted by.
// False if the collection doesn't exist or belongs to another user.
export async function setCollectionFavorite(
  userId: string,
  collectionId: string,
  isFavorite: boolean,
): Promise<boolean> {
  const count = await prisma.$executeRaw`
    UPDATE "Collection" SET "isFavorite" = ${isFavorite}
    WHERE "id" = ${collectionId} AND "userId" = ${userId}
  `;
  return count > 0;
}

// Only removes the collection and its links to items, not the items themselves.
// False if the collection doesn't exist or belongs to another user.
export async function deleteCollection(userId: string, collectionId: string): Promise<boolean> {
  const { count } = await prisma.collection.deleteMany({ where: { id: collectionId, userId } });
  return count > 0;
}
