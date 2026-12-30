import { COLLECTION_GRID_CLASSES } from "@/components/collections/collection-grid";
import { CollectionCard } from "@/components/dashboard/CollectionCard";
import { EmptyState } from "@/components/shared/EmptyState";
import type { DashboardCollection } from "@/types/dashboard";

interface CollectionGridProps {
  collections: DashboardCollection[];
}

export function CollectionGrid({ collections }: CollectionGridProps) {
  if (collections.length === 0) {
    return <EmptyState message="No collections yet." />;
  }

  return (
    <div className={COLLECTION_GRID_CLASSES}>
      {collections.map((collection) => (
        <CollectionCard key={collection.id} collection={collection} />
      ))}
    </div>
  );
}
