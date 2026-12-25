import Link from "next/link";

export default function ItemTypeNotFound() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col items-center gap-2 py-24 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">Item type not found</h1>
      <p className="text-muted-foreground">There is no item type at this address.</p>
      <Link href="/dashboard" className="mt-2 text-sm underline underline-offset-4">
        Back to dashboard
      </Link>
    </div>
  );
}
