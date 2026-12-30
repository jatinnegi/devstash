import { useRef, useState } from "react";
import { toast } from "sonner";

type SaveResult = { success: true } | { success: false; error: string };

interface UseSavedToggleOptions {
  // The saved state, from the server.
  value: boolean;
  save: (value: boolean) => Promise<SaveResult>;
  onSaved?: (value: boolean) => void;
  // One toast for quick changes in a row, instead of a stack.
  toastId: string;
  // The toast after turning it on or off.
  messages: { on: string; off: string };
}

// Shows a change right away, and goes back to the saved state if saving fails.
// Not `useOptimistic`: its transition would keep the item drawer from opening or closing until
// the change is saved.
export function useSavedToggle({
  value: saved,
  save,
  onSaved,
  toastId,
  messages,
}: UseSavedToggleOptions) {
  // What the user chose, until the server's data has caught up.
  const [chosen, setChosen] = useState<boolean | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const lastRequest = useRef(0);

  if (chosen === saved && !isSaving) {
    setChosen(null);
  }
  const value = chosen ?? saved;

  async function toggle() {
    const next = !value;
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
      toast.error(error, { id: toastId });
    } else {
      toast.success(next ? messages.on : messages.off, { id: toastId });
    }
  }

  return { value, toggle };
}
