import { Skeleton } from "@/components/ui/skeleton";

export default function SettingsLoading() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-10 pb-10">
      <header className="flex flex-col gap-2">
        <Skeleton className="h-9 w-32" />
        <Skeleton className="h-5 w-64" />
      </header>

      <section className="flex flex-col gap-4">
        <Skeleton className="h-6 w-20" />
        <Skeleton className="h-8 w-64 rounded-lg" />
      </section>

      <section className="flex flex-col gap-4">
        <Skeleton className="h-6 w-20" />
        <Skeleton className="h-88 rounded-xl" />
      </section>

      <section className="flex flex-col gap-4">
        <Skeleton className="h-6 w-20" />
        <Skeleton className="h-20 rounded-xl" />
      </section>

      <section className="flex flex-col gap-4">
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-8 w-40 rounded-lg" />
      </section>

      <section className="flex flex-col gap-4">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-16 rounded-xl" />
      </section>
    </div>
  );
}
