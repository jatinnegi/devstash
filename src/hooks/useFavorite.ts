import { useSavedToggle } from "@/hooks/useSavedToggle";
import type { SetFavoriteResult } from "@/types/favorites";

interface UseFavoriteOptions {
  // The saved state, from the server.
  isFavorite: boolean;
  save: (isFavorite: boolean) => Promise<SetFavoriteResult>;
  onSaved?: (isFavorite: boolean) => void;
}

export function useFavorite({ isFavorite, save, onSaved }: UseFavoriteOptions) {
  const { value, toggle } = useSavedToggle({
    value: isFavorite,
    save,
    onSaved,
    toastId: "favorite",
    messages: { on: "Added to favorites", off: "Removed from favorites" },
  });

  return { isFavorite: value, toggleFavorite: toggle };
}
