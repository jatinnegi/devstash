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
    <div className="grid grid-cols-1 gap-4 md:group-data-[sidebar=collapsed]/app:grid-cols-2 lg:grid-cols-2">
      {items.map((item) => (
        <ItemCard key={item.id} item={item} />
      ))}
    </div>
  );
}
