import type { Metadata } from "next";

import { CollectionGrid } from "@/components/collections/CollectionGrid";
import { PageNavigation } from "@/components/shared/PageNavigation";
import { getCollectionsPage } from "@/lib/db/collections";
import { getCurrentUserId } from "@/lib/db/user";
import { parsePage } from "@/lib/pagination";

export const metadata: Metadata = { title: "Collections · DevStash" };

export default async function CollectionsPage({ searchParams }: PageProps<"/collections">) {
  const [query, userId] = await Promise.all([searchParams, getCurrentUserId()]);
  const collections = await getCollectionsPage(userId, parsePage(query.page));

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 pb-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight">Collections</h1>
        <p className="text-muted-foreground">
          {collections.total} {collections.total === 1 ? "collection" : "collections"}
        </p>
      </header>

      <CollectionGrid collections={collections.rows} />
      <PageNavigation
        pathname="/collections"
        page={collections.page}
        totalPages={collections.totalPages}
      />
    </div>
  );
}
