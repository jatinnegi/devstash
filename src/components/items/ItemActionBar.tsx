"use client";

import { Copy, Download, Pencil, Pin } from "lucide-react";

import { DeleteItemDialog } from "@/components/items/DeleteItemDialog";
import { copyToClipboard } from "@/components/shared/copy-to-clipboard";
import { FavoriteStar } from "@/components/shared/FavoriteStar";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { DashboardItem } from "@/types/dashboard";

interface ItemActionBarProps {
  item: DashboardItem | null;
  isFavorite: boolean;
  // Null while loading.
  onToggleFavorite: (() => void) | null;
  isPinned: boolean;
  // Null while loading.
  onTogglePin: (() => void) | null;
  // Null while loading and for items without text (files and images).
  copyText: string | null;
  // Only for files and images, where it replaces Copy.
  downloadUrl: string | null;
  // Null while loading, because editing needs the full item.
  onEdit: (() => void) | null;
  // Null while loading.
  onDeleted: (() => void) | null;
}

export function ItemActionBar({
  item,
  isFavorite,
  onToggleFavorite,
  isPinned,
  onTogglePin,
  copyText,
  downloadUrl,
  onEdit,
  onDeleted,
}: ItemActionBarProps) {
  return (
    <div className="-mx-2 flex items-center gap-1">
      <Button
        variant="ghost"
        aria-pressed={isFavorite}
        disabled={!onToggleFavorite}
        onClick={() => onToggleFavorite?.()}
        className={cn(
          isFavorite &&
            "text-amber-600 hover:text-amber-600 dark:text-amber-400 dark:hover:text-amber-400",
        )}
      >
        <FavoriteStar isFavorite={isFavorite} />
        Favorite
      </Button>
      <Button
        variant="ghost"
        aria-pressed={isPinned}
        disabled={!onTogglePin}
        onClick={() => onTogglePin?.()}
      >
        <Pin className={cn(isPinned && "fill-current")} />
        Pin
      </Button>
      {downloadUrl ? (
        <a
          href={downloadUrl}
          download
          aria-label="Download"
          className={buttonVariants({ variant: "ghost" })}
        >
          <Download />
          {/* Too long for phones, where it would push the last button off the screen. */}
          <span className="hidden sm:inline">Download</span>
        </a>
      ) : (
        <Button
          variant="ghost"
          disabled={!copyText}
          onClick={() => copyText && copyToClipboard(copyText)}
        >
          <Copy />
          Copy
        </Button>
      )}
      <Button
        variant="ghost"
        className="ml-auto"
        disabled={!onEdit}
        onClick={() => onEdit?.()}
      >
        <Pencil />
        Edit
      </Button>
      <DeleteItemDialog item={item} onDeleted={onDeleted} />
    </div>
  );
}
