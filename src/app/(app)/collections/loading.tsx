import { CollectionGridSkeleton } from "@/components/collections/CollectionGridSkeleton";
import { Skeleton } from "@/components/ui/skeleton";

export default function CollectionsLoading() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 pb-10">
      <header className="flex flex-col gap-2">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-5 w-24" />
      </header>

      <CollectionGridSkeleton />
    </div>
  );
}
