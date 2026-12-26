"use client";

import { Copy, Pencil, Pin, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { DashboardItem } from "@/types/dashboard";

interface ItemActionBarProps {
  item: DashboardItem | null;
  // Null while loading and for items without text (files and images).
  copyText: string | null;
  // Null while loading, because editing needs the full item.
  onEdit: (() => void) | null;
}

// Copy and Edit work; the other buttons just show the item's state so far.
export function ItemActionBar({ item, copyText, onEdit }: ItemActionBarProps) {
  async function handleCopy() {
    if (!copyText) {
      return;
    }
    try {
      await navigator.clipboard.writeText(copyText);
      toast.success("Copied to clipboard");
    } catch {
      toast.error("Couldn't copy to the clipboard");
    }
  }

  return (
    <div className="-mx-2 flex items-center gap-1">
      <Button
        variant="ghost"
        aria-pressed={item?.isFavorite ?? false}
        className={cn(
          item?.isFavorite &&
            "text-amber-600 hover:text-amber-600 dark:text-amber-400 dark:hover:text-amber-400",
        )}
      >
        <Star className={cn(item?.isFavorite && "fill-amber-400 text-amber-400")} />
        Favorite
      </Button>
      <Button variant="ghost" aria-pressed={item?.isPinned ?? false}>
        <Pin className={cn(item?.isPinned && "fill-current")} />
        Pin
      </Button>
      <Button variant="ghost" disabled={!copyText} onClick={handleCopy}>
        <Copy />
        Copy
      </Button>
      <Button
        variant="ghost"
        className="ml-auto"
        disabled={!onEdit}
        onClick={() => onEdit?.()}
      >
        <Pencil />
        Edit
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Delete"
        className="text-destructive hover:text-destructive"
      >
        <Trash2 />
      </Button>
    </div>
  );
}
