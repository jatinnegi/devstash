import { Star } from "lucide-react";

import { cn } from "@/lib/utils";

interface FavoriteStarProps {
  isFavorite: boolean;
}

// The star of a favorite button: filled for favorites, an outline otherwise.
export function FavoriteStar({ isFavorite }: FavoriteStarProps) {
  return <Star className={cn(isFavorite && "fill-amber-400 text-amber-400")} />;
}
