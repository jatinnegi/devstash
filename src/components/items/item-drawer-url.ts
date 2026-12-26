export const ITEM_PARAM = "item";

// Marks history entries that were added by clicking a card.
export function createItemHistoryState() {
  return { openedFromCard: true };
}

export function removeItemFromUrl() {
  const params = new URLSearchParams(window.location.search);
  if (!params.has(ITEM_PARAM)) {
    return;
  }

  // Going back removes the entry the card added, so Back doesn't need an extra press later.
  if (window.history.state?.openedFromCard) {
    window.history.back();
    return;
  }

  // Opened from a link or a reload: there may be no page of ours to go back to.
  params.delete(ITEM_PARAM);
  const query = params.toString();
  window.history.replaceState(null, "", window.location.pathname + (query ? `?${query}` : ""));
}
