export const ITEM_PARAM = "item";

// Marks history entries that were added by opening an item inside the app. Always a new object,
// because Next.js adds its own fields to it and ignores a URL change that already has them.
function createItemHistoryState() {
  return { openedInApp: true };
}

// Updates the URL without asking the server for the page again.
export function addItemToUrl(itemId: string) {
  const params = new URLSearchParams(window.location.search);
  const isItemOpen = params.has(ITEM_PARAM);
  params.set(ITEM_PARAM, itemId);

  if (isItemOpen) {
    // Replaces the open item, so closing the drawer doesn't go back to it.
    const state = window.history.state?.openedInApp ? createItemHistoryState() : null;
    window.history.replaceState(state, "", `?${params}`);
    return;
  }
  window.history.pushState(createItemHistoryState(), "", `?${params}`);
}

export function removeItemFromUrl() {
  const params = new URLSearchParams(window.location.search);
  if (!params.has(ITEM_PARAM)) {
    return;
  }

  // Going back removes the entry that was added, so Back doesn't need an extra press later.
  if (window.history.state?.openedInApp) {
    window.history.back();
    return;
  }

  // Opened from a link or a reload: there may be no page of ours to go back to.
  params.delete(ITEM_PARAM);
  const query = params.toString();
  window.history.replaceState(null, "", window.location.pathname + (query ? `?${query}` : ""));
}
