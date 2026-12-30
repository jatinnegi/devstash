import { COLLECTION_GRID_CLASSES } from "@/components/collections/collection-grid";
import { Skeleton } from "@/components/ui/skeleton";

const CARD_COUNT = 6;

export function CollectionGridSkeleton() {
  return (
    <div className={COLLECTION_GRID_CLASSES}>
      {Array.from({ length: CARD_COUNT }, (_, i) => (
        <Skeleton key={i} className="h-32 rounded-xl" />
      ))}
    </div>
  );
}
