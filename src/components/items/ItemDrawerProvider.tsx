"use client";

import { createContext, Suspense, useCallback, useContext, useMemo, useState } from "react";

import { ItemDrawer } from "@/components/items/ItemDrawer";
import { createItemHistoryState, ITEM_PARAM } from "@/components/items/item-drawer-url";
import type { DashboardItem } from "@/types/dashboard";

interface ItemDrawerContextValue {
  openItem: (item: DashboardItem) => void;
}

const ItemDrawerContext = createContext<ItemDrawerContextValue | null>(null);

// The URL (`?item=<id>`) decides which item is open, so links, reloads and Back all work.
export function ItemDrawerProvider({ children }: { children: React.ReactNode }) {
  // The clicked card's data, shown in the drawer header until the full item has loaded.
  const [preview, setPreview] = useState<DashboardItem | null>(null);

  const openItem = useCallback((item: DashboardItem) => {
    setPreview(item);
    const params = new URLSearchParams(window.location.search);
    params.set(ITEM_PARAM, item.id);
    // Updates the URL without asking the server for the page again.
    window.history.pushState(createItemHistoryState(), "", `?${params}`);
  }, []);

  const value = useMemo(() => ({ openItem }), [openItem]);

  return (
    <ItemDrawerContext value={value}>
      {children}
      {/* The drawer reads the search params, which aren't known during prerendering. */}
      <Suspense fallback={null}>
        <ItemDrawer preview={preview} />
      </Suspense>
    </ItemDrawerContext>
  );
}

export function useItemDrawer(): ItemDrawerContextValue {
  const context = useContext(ItemDrawerContext);
  if (!context) {
    throw new Error("useItemDrawer must be used within an ItemDrawerProvider");
  }
  return context;
}
