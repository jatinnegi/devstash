"use client";

import { createContext, use } from "react";

import type { CollectionOption } from "@/types/collections";

type OptionsPromise = Promise<CollectionOption[] | null>;

const CollectionOptionsContext = createContext<OptionsPromise | null>(null);

interface CollectionOptionsProviderProps {
  optionsPromise: OptionsPromise;
  children: React.ReactNode;
}

// Shares the user's collections with the item forms and the search. The app layout loads them, so
// `router.refresh()` updates them too.
export function CollectionOptionsProvider({
  optionsPromise,
  children,
}: CollectionOptionsProviderProps) {
  return <CollectionOptionsContext value={optionsPromise}>{children}</CollectionOptionsContext>;
}

// Suspends until the collections have loaded; null if they couldn't be loaded.
export function useCollectionOptions(): CollectionOption[] | null {
  const optionsPromise = use(CollectionOptionsContext);
  if (!optionsPromise) {
    throw new Error("useCollectionOptions must be used within a CollectionOptionsProvider");
  }
  return use(optionsPromise);
}
