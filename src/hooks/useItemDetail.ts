"use client";

import { useEffect, useState } from "react";

import type { ItemDetail, ItemDetailResponse } from "@/types/items";

type ItemDetailState =
  | { status: "loading" }
  | { status: "success"; item: ItemDetail }
  | { status: "notFound" }
  | { status: "signedOut" }
  | { status: "error" };

async function fetchItemDetail(itemId: string, signal: AbortSignal): Promise<ItemDetailState> {
  const response = await fetch(`/api/items/${encodeURIComponent(itemId)}`, { signal });
  if (response.status === 404) {
    return { status: "notFound" };
  }
  if (response.status === 401) {
    return { status: "signedOut" };
  }

  const body: ItemDetailResponse = await response.json();
  return body.success ? { status: "success", item: body.data } : { status: "error" };
}

// Loads one item when the component mounts. Use the item ID as its `key` to load another one.
export function useItemDetail(itemId: string) {
  const [state, setState] = useState<ItemDetailState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    fetchItemDetail(itemId, controller.signal)
      .catch((): ItemDetailState => ({ status: "error" }))
      .then((result) => {
        if (!controller.signal.aborted) {
          setState(result);
        }
      });

    return () => controller.abort();
  }, [itemId, attempt]);

  function retry() {
    setState({ status: "loading" });
    setAttempt((prev) => prev + 1);
  }

  // Shows an item the server just returned, without loading it again.
  function setItem(item: ItemDetail) {
    setState({ status: "success", item });
  }

  // Changes part of the loaded item, which may have been saved with other changes meanwhile.
  function patchItem(changes: Partial<ItemDetail>) {
    setState((prev) =>
      prev.status === "success" ? { ...prev, item: { ...prev.item, ...changes } } : prev,
    );
  }

  return { state, retry, setItem, patchItem };
}
