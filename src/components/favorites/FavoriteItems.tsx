"use client";

import { useState } from "react";

import { FAVORITE_ROW_LINK_CLASSES, FavoriteRow } from "@/components/favorites/FavoriteRow";
import { FavoritesSection } from "@/components/favorites/FavoritesSection";
import { ItemCardLink } from "@/components/items/ItemCardLink";
import { TypeIcon } from "@/components/shared/TypeIcon";
import { Badge } from "@/components/ui/badge";
import { FAVORITE_ITEM_SORTS, sortFavoriteItems, type FavoriteItemSort } from "@/lib/favorites";
import type { DashboardItem } from "@/types/dashboard";

interface FavoriteItemsProps {
  items: DashboardItem[];
}

export function FavoriteItems({ items }: FavoriteItemsProps) {
  const [sort, setSort] = useState<FavoriteItemSort>("newest");

  return (
    <FavoritesSection
      title="Items"
      count={items.length}
      emptyMessage="No favorite items yet."
      sorts={FAVORITE_ITEM_SORTS}
      sort={sort}
      onSortChange={setSort}
    >
      {sortFavoriteItems(items, sort).map((item) => (
        <li key={item.id}>
          <ItemCardLink item={item} className={FAVORITE_ROW_LINK_CLASSES}>
            <FavoriteRow
              icon={
                <TypeIcon
                  icon={item.itemType?.icon ?? ""}
                  color={item.itemType?.color}
                  className="size-3.5 shrink-0"
                />
              }
              name={item.title}
              badge={
                item.itemType && (
                  <Badge
                    variant="outline"
                    className="h-4 rounded-sm px-1.5 text-[0.6875rem] font-normal text-muted-foreground"
                  >
                    {item.itemType.name}
                  </Badge>
                )
              }
              createdAt={item.createdAt}
            />
          </ItemCardLink>
        </li>
      ))}
    </FavoritesSection>
  );
}
