import { getItemTypeSortIndex } from "@/lib/item-types";
import type { FavoriteCollection } from "@/types/collections";
import type { DashboardItem } from "@/types/dashboard";

export const FAVORITE_COLLECTION_SORTS = ["newest", "oldest", "name-asc", "name-desc"] as const;
export const FAVORITE_ITEM_SORTS = [...FAVORITE_COLLECTION_SORTS, "type"] as const;

export type FavoriteCollectionSort = (typeof FAVORITE_COLLECTION_SORTS)[number];
export type FavoriteItemSort = (typeof FAVORITE_ITEM_SORTS)[number];

interface SortableRow {
  name: string;
  createdAt: string;
}

// Ignores case and sorts "Step 2" before "Step 10".
const NAME_COLLATOR = new Intl.Collator("en", { sensitivity: "base", numeric: true });

// ISO dates sort correctly as text.
function compareDates(a: string, b: string): number {
  return a === b ? 0 : a < b ? -1 : 1;
}

function compareRows(a: SortableRow, b: SortableRow, sort: FavoriteCollectionSort): number {
  switch (sort) {
    case "newest":
      return compareDates(b.createdAt, a.createdAt);
    case "oldest":
      return compareDates(a.createdAt, b.createdAt);
    case "name-asc":
      return NAME_COLLATOR.compare(a.name, b.name);
    case "name-desc":
      return NAME_COLLATOR.compare(b.name, a.name);
  }
}

// Same order as the types in the sidebar; custom types follow by name.
function compareTypes(a: DashboardItem, b: DashboardItem): number {
  const aType = a.itemType?.name ?? "";
  const bType = b.itemType?.name ?? "";
  return (
    getItemTypeSortIndex(aType) - getItemTypeSortIndex(bType) || NAME_COLLATOR.compare(aType, bType)
  );
}

// Within the same type, newest first.
export function sortFavoriteItems(items: DashboardItem[], sort: FavoriteItemSort): DashboardItem[] {
  const toRow = ({ title, createdAt }: DashboardItem) => ({ name: title, createdAt });

  return items.toSorted((a, b) =>
    sort === "type"
      ? compareTypes(a, b) || compareRows(toRow(a), toRow(b), "newest")
      : compareRows(toRow(a), toRow(b), sort),
  );
}

export function sortFavoriteCollections(
  collections: FavoriteCollection[],
  sort: FavoriteCollectionSort,
): FavoriteCollection[] {
  return collections.toSorted((a, b) => compareRows(a, b, sort));
}
