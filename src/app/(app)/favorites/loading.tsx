import { Skeleton } from "@/components/ui/skeleton";

const SECTION_ROW_COUNTS = [8, 4];

export default function FavoritesLoading() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 pb-10">
      <Skeleton className="h-9 w-40" />

      {SECTION_ROW_COUNTS.map((rowCount, section) => (
        <div key={section} className="flex flex-col">
          <div className="flex h-9 items-center border-b px-2">
            <Skeleton className="h-4 w-28" />
          </div>
          <div className="flex flex-col py-1">
            {Array.from({ length: rowCount }, (_, row) => (
              <div key={row} className="flex h-7 items-center px-2">
                <Skeleton className="h-4 w-full" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
