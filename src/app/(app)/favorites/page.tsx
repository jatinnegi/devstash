import type { Metadata } from "next";

import { FavoriteCollections } from "@/components/favorites/FavoriteCollections";
import { FavoriteItems } from "@/components/favorites/FavoriteItems";
import { EmptyState } from "@/components/shared/EmptyState";
import { getFavoriteCollections } from "@/lib/db/collections";
import { getFavoriteItems } from "@/lib/db/items";
import { getCurrentUserId } from "@/lib/db/user";

export const metadata: Metadata = { title: "Favorites · DevStash" };

export default async function FavoritesPage() {
  const userId = await getCurrentUserId();
  const [items, collections] = await Promise.all([
    getFavoriteItems(userId),
    getFavoriteCollections(userId),
  ]);
  const isEmpty = items.length === 0 && collections.length === 0;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 pb-10">
      <h1 className="text-3xl font-semibold tracking-tight">Favorites</h1>

      {isEmpty ? (
        <EmptyState message="No favorites yet. Star an item or a collection to find it here." />
      ) : (
        <>
          <FavoriteItems items={items} />
          <FavoriteCollections collections={collections} />
        </>
      )}
    </div>
  );
}
