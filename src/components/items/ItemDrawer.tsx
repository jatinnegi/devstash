"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { ItemDrawerContent } from "@/components/items/ItemDrawerContent";
import { ITEM_PARAM, removeItemFromUrl } from "@/components/items/item-drawer-url";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import type { DashboardItem } from "@/types/dashboard";

interface ItemDrawerProps {
  preview: DashboardItem | null;
}

export function ItemDrawer({ preview }: ItemDrawerProps) {
  const itemId = useSearchParams().get(ITEM_PARAM);
  // Keeps the last item on screen while the drawer slides out.
  const [shownId, setShownId] = useState(itemId);
  if (itemId && itemId !== shownId) {
    setShownId(itemId);
  }

  return (
    <Sheet
      open={Boolean(itemId)}
      onOpenChange={(open) => {
        if (!open) {
          removeItemFromUrl();
        }
      }}
    >
      <SheetContent className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-lg">
        {shownId && (
          <ItemDrawerContent
            key={shownId}
            itemId={shownId}
            preview={preview?.id === shownId ? preview : null}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}
