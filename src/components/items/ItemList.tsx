import { ITEM_GRID_CLASSES } from "@/components/items/item-grid";
import { ItemCard } from "@/components/items/ItemCard";
import { EmptyState } from "@/components/shared/EmptyState";
import type { DashboardItem } from "@/types/dashboard";

interface ItemListProps {
  items: DashboardItem[];
  emptyMessage: string;
}

export function ItemList({ items, emptyMessage }: ItemListProps) {
  if (items.length === 0) {
    return <EmptyState message={emptyMessage} />;
  }

  return (
    <div className={ITEM_GRID_CLASSES}>
      {items.map((item) => (
        <ItemCard key={item.id} item={item} />
      ))}
    </div>
  );
}
