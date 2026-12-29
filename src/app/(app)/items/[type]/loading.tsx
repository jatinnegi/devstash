import { ItemGridSkeleton } from "@/components/items/ItemGridSkeleton";
import { Skeleton } from "@/components/ui/skeleton";

export default function ItemsLoading() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 pb-10">
      <header className="flex items-center gap-4">
        <Skeleton className="size-12 rounded-lg" />
        <div className="flex flex-col gap-2">
          <Skeleton className="h-9 w-40" />
          <Skeleton className="h-5 w-20" />
        </div>
      </header>

      <ItemGridSkeleton />
    </div>
  );
}
