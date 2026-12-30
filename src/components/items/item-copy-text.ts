import type { ItemDetail, ItemDetailResponse } from "@/types/items";

// The text Copy puts on the clipboard; null for files and images.
export function getItemCopyText(item: ItemDetail): string | null {
  return item.url ?? item.content;
}

// For the item cards, whose data doesn't include the content.
export async function fetchItemCopyText(itemId: string): Promise<string> {
  const response = await fetch(`/api/items/${encodeURIComponent(itemId)}`);
  const body: ItemDetailResponse = await response.json();
  const text = body.success ? getItemCopyText(body.data) : null;
  if (!text) {
    throw new Error("The item has no text or couldn't be loaded");
  }
  return text;
}
