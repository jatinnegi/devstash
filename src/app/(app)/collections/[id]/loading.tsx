import { SkeletonCards } from "@/components/items/ItemGridSkeleton";
import { Skeleton } from "@/components/ui/skeleton";

export default function CollectionLoading() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 pb-10">
      <header className="flex flex-col gap-2">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-5 w-72 max-w-full" />
        <Skeleton className="h-4 w-16" />
      </header>

      <SkeletonCards />
    </div>
  );
}
