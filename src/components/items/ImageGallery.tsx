import { ImageCard } from "@/components/items/ImageCard";
import { IMAGE_GRID_CLASSES } from "@/components/items/item-grid";
import { EmptyState } from "@/components/shared/EmptyState";
import type { DashboardItem } from "@/types/dashboard";

interface ImageGalleryProps {
  items: DashboardItem[];
  emptyMessage: string;
}

export function ImageGallery({ items, emptyMessage }: ImageGalleryProps) {
  if (items.length === 0) {
    return <EmptyState message={emptyMessage} />;
  }

  return (
    <div className={IMAGE_GRID_CLASSES}>
      {items.map((item) => (
        <ImageCard key={item.id} item={item} />
      ))}
    </div>
  );
}
