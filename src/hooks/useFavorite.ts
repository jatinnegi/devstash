import { useRef, useState } from "react";
import { toast } from "sonner";

import type { SetFavoriteResult } from "@/types/favorites";

// One toast for quick changes in a row, instead of a stack.
const TOAST_ID = "favorite";

interface UseFavoriteOptions {
  // The saved state, from the server.
  isFavorite: boolean;
  save: (isFavorite: boolean) => Promise<SetFavoriteResult>;
  onSaved?: (isFavorite: boolean) => void;
}

// Shows a change right away, and goes back to the saved state if saving fails.
// Not `useOptimistic`: its transition would keep the item drawer from opening or closing until
// the change is saved.
export function useFavorite({ isFavorite: saved, save, onSaved }: UseFavoriteOptions) {
  // What the user chose, until the server's data has caught up.
  const [chosen, setChosen] = useState<boolean | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const lastRequest = useRef(0);

  if (chosen === saved && !isSaving) {
    setChosen(null);
  }
  const isFavorite = chosen ?? saved;

  async function toggleFavorite() {
    const next = !isFavorite;
    const request = ++lastRequest.current;
    setChosen(next);
    setIsSaving(true);

    let error: string | null = null;
    try {
      const result = await save(next);
      if (result.success) {
        onSaved?.(next);
      } else {
        error = result.error;
      }
    } catch {
      // The connection dropped, or the proxy redirected a signed-out user to the sign-in page.
      error = "Could not save. Check your connection and that you're still signed in.";
    }

    // After quick clicks only the last one counts. Next.js runs Server Actions one at a time.
    if (request !== lastRequest.current) {
      return;
    }
    setIsSaving(false);
    if (error) {
      setChosen(null);
      toast.error(error, { id: TOAST_ID });
    } else {
      toast.success(next ? "Added to favorites" : "Removed from favorites", { id: TOAST_ID });
    }
  }

  return { isFavorite, toggleFavorite };
}
