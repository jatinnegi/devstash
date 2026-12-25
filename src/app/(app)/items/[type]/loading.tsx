import { Skeleton } from "@/components/ui/skeleton";

const ITEM_CARD_COUNT = 6;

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

      <div className="grid grid-cols-1 gap-4 md:group-data-[sidebar=collapsed]/app:grid-cols-2 lg:grid-cols-2">
        {Array.from({ length: ITEM_CARD_COUNT }, (_, i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
    </div>
  );
}
