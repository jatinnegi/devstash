import type { Metadata } from "next";

import { CollectionGrid } from "@/components/collections/CollectionGrid";
import { getAllCollections } from "@/lib/db/collections";
import { getCurrentUserId } from "@/lib/db/user";

export const metadata: Metadata = { title: "Collections · DevStash" };

export default async function CollectionsPage() {
  const userId = await getCurrentUserId();
  const collections = await getAllCollections(userId);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 pb-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight">Collections</h1>
        <p className="text-muted-foreground">
          {collections.length} {collections.length === 1 ? "collection" : "collections"}
        </p>
      </header>

      <CollectionGrid collections={collections} />
    </div>
  );
}
