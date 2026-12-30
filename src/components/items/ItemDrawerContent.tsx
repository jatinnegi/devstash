"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { setItemFavorite, toggleItemPin } from "@/actions/items";
import { ItemActionBar } from "@/components/items/ItemActionBar";
import { ItemDetails } from "@/components/items/ItemDetails";
import { ItemDrawerHeader } from "@/components/items/ItemDrawerHeader";
import { ItemDrawerMessage } from "@/components/items/ItemDrawerMessage";
import { getItemCopyText } from "@/components/items/item-copy-text";
import { getItemFileUrl } from "@/components/items/item-file-url";
import { ItemEditForm } from "@/components/items/ItemEditForm";
import { removeItemFromUrl } from "@/components/items/item-drawer-url";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useFavorite } from "@/hooks/useFavorite";
import { useItemDetail } from "@/hooks/useItemDetail";
import { useSavedToggle } from "@/hooks/useSavedToggle";
import type { DashboardItem } from "@/types/dashboard";
import type { ItemDetail } from "@/types/items";

interface ItemDrawerContentProps {
  itemId: string;
  preview: DashboardItem | null;
}

export function ItemDrawerContent({ itemId, preview }: ItemDrawerContentProps) {
  const router = useRouter();
  const { state, retry, setItem, patchItem } = useItemDetail(itemId);
  const [isEditing, setIsEditing] = useState(false);
  const detail = state.status === "success" ? state.item : null;
  const { isFavorite, toggleFavorite } = useFavorite({
    isFavorite: (detail ?? preview)?.isFavorite ?? false,
    save: (next) => setItemFavorite(itemId, next),
    onSaved: (next) => patchItem({ isFavorite: next }),
  });
  const { value: isPinned, toggle: togglePin } = useSavedToggle({
    value: (detail ?? preview)?.isPinned ?? false,
    save: (next) => toggleItemPin(itemId, next),
    onSaved: (next) => patchItem({ isPinned: next }),
    toastId: "pin",
    messages: { on: "Item pinned", off: "Item unpinned" },
  });

  function handleSaved(item: ItemDetail) {
    setItem(item);
    setIsEditing(false);
    // Updates the cards behind the drawer.
    router.refresh();
  }

  function handleDeleted() {
    // Closes the drawer.
    removeItemFromUrl();
    router.refresh();
  }

  if (state.status === "notFound") {
    return (
      <ItemDrawerMessage
        title="Item not found"
        description="It may have been deleted, or the link is wrong."
      />
    );
  }
  if (state.status === "signedOut") {
    return (
      <ItemDrawerMessage
        title="You're signed out"
        description="Reload the page to sign in again."
        action={<Button onClick={() => window.location.reload()}>Reload</Button>}
      />
    );
  }
  if (state.status === "error") {
    return (
      <ItemDrawerMessage
        title="Couldn't load this item"
        description="Check your connection and try again."
        action={<Button onClick={retry}>Try again</Button>}
      />
    );
  }

  if (detail && isEditing) {
    return (
      <ItemEditForm item={detail} onCancel={() => setIsEditing(false)} onSaved={handleSaved} />
    );
  }

  return (
    <>
      <div className="flex flex-col gap-4 border-b p-5">
        <ItemDrawerHeader item={detail ?? preview} detail={detail} />
        <ItemActionBar
          item={detail ?? preview}
          isFavorite={isFavorite}
          onToggleFavorite={detail && toggleFavorite}
          isPinned={isPinned}
          onTogglePin={detail && togglePin}
          copyText={detail && getItemCopyText(detail)}
          downloadUrl={detail?.contentType === "FILE" ? getItemFileUrl(detail.id) : null}
          onEdit={detail && (() => setIsEditing(true))}
          onDeleted={detail && handleDeleted}
        />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        {detail ? <ItemDetails item={detail} /> : <ItemDetailsSkeleton />}
      </div>
    </>
  );
}

function ItemDetailsSkeleton() {
  return (
    <div role="status" aria-label="Loading item" className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-4 w-3/4" />
      </div>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-48 w-full rounded-lg" />
      </div>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-12" />
        <Skeleton className="h-5 w-40" />
      </div>
    </div>
  );
}
