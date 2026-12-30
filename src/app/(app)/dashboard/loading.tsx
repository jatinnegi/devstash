import { CollectionGridSkeleton } from "@/components/collections/CollectionGridSkeleton";
import { Skeleton } from "@/components/ui/skeleton";

const STAT_CARD_COUNT = 4;
const ITEM_ROW_COUNT = 4;

export default function DashboardLoading() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-10 pb-10">
      <header className="flex flex-col gap-2">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-5 w-64" />
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: STAT_CARD_COUNT }, (_, i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>

      <section className="flex flex-col gap-4">
        <Skeleton className="h-6 w-40" />
        <CollectionGridSkeleton />
      </section>

      <section className="flex flex-col gap-4">
        <Skeleton className="h-6 w-32" />
        <div className="flex flex-col gap-3">
          {Array.from({ length: ITEM_ROW_COUNT }, (_, i) => (
            <Skeleton key={i} className="h-16 rounded-xl" />
          ))}
        </div>
      </section>
    </div>
  );
}
