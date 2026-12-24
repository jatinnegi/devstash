import { Skeleton } from "@/components/ui/skeleton";

const TYPE_ROW_COUNT = 7;

export default function ProfileLoading() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-10 pb-10">
      <header className="flex flex-col gap-2">
        <Skeleton className="h-9 w-32" />
        <Skeleton className="h-5 w-48" />
      </header>

      <Skeleton className="h-24 rounded-xl" />

      <section className="flex flex-col gap-4">
        <Skeleton className="h-6 w-24" />
        <div className="grid grid-cols-2 gap-4">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
        </div>
        <div className="flex flex-col gap-2">
          {Array.from({ length: TYPE_ROW_COUNT }, (_, i) => (
            <Skeleton key={i} className="h-12 rounded-lg" />
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-20 rounded-xl" />
      </section>
    </div>
  );
}
