"use client";

import { Folder } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { FAVORITE_ROW_LINK_CLASSES, FavoriteRow } from "@/components/favorites/FavoriteRow";
import { FavoritesSection } from "@/components/favorites/FavoritesSection";
import {
  FAVORITE_COLLECTION_SORTS,
  sortFavoriteCollections,
  type FavoriteCollectionSort,
} from "@/lib/favorites";
import type { FavoriteCollection } from "@/types/collections";

interface FavoriteCollectionsProps {
  collections: FavoriteCollection[];
}

export function FavoriteCollections({ collections }: FavoriteCollectionsProps) {
  const [sort, setSort] = useState<FavoriteCollectionSort>("newest");

  return (
    <FavoritesSection
      title="Collections"
      count={collections.length}
      emptyMessage="No favorite collections yet."
      sorts={FAVORITE_COLLECTION_SORTS}
      sort={sort}
      onSortChange={setSort}
    >
      {sortFavoriteCollections(collections, sort).map(({ id, name, createdAt }) => (
        <li key={id}>
          <Link href={`/collections/${id}`} className={FAVORITE_ROW_LINK_CLASSES}>
            <FavoriteRow
              icon={<Folder className="size-3.5 shrink-0 text-muted-foreground" />}
              name={name}
              createdAt={createdAt}
            />
          </Link>
        </li>
      ))}
    </FavoritesSection>
  );
}
