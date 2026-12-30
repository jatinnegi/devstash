import Link from "next/link";

export default function CollectionNotFound() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col items-center gap-2 py-24 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">Collection not found</h1>
      <p className="text-muted-foreground">It may have been deleted.</p>
      <Link href="/collections" className="mt-2 text-sm underline underline-offset-4">
        View all collections
      </Link>
    </div>
  );
}
