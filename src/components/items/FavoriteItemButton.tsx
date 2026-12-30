"use client";

import { setItemFavorite } from "@/actions/items";
import { FavoriteStar } from "@/components/shared/FavoriteStar";
import { Button } from "@/components/ui/button";
import { useFavorite } from "@/hooks/useFavorite";
import { cn } from "@/lib/utils";
import type { DashboardItem } from "@/types/dashboard";

interface FavoriteItemButtonProps {
  item: DashboardItem;
  className?: string;
}

// Adds an item to the favorites from its card, without opening the drawer.
export function FavoriteItemButton({ item, className }: FavoriteItemButtonProps) {
  const { isFavorite, toggleFavorite } = useFavorite({
    isFavorite: item.isFavorite,
    save: (next) => setItemFavorite(item.id, next),
  });

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label={`Favorite ${item.title}`}
      title="Favorite"
      aria-pressed={isFavorite}
      onClick={toggleFavorite}
      className={cn("text-muted-foreground", className)}
    >
      <FavoriteStar isFavorite={isFavorite} />
    </Button>
  );
}
