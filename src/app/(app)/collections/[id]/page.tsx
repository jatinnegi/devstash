import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CollectionActionBar } from "@/components/collections/CollectionActionBar";
import { ItemList } from "@/components/items/ItemList";
import { PageNavigation } from "@/components/shared/PageNavigation";
import { getCollectionById } from "@/lib/db/collections";
import { getItemsByCollection } from "@/lib/db/items";
import { getCurrentUserId } from "@/lib/db/user";
import { parsePage } from "@/lib/pagination";
import { collectionIdSchema } from "@/lib/validations/collections";

export async function generateMetadata({
  params,
}: PageProps<"/collections/[id]">): Promise<Metadata> {
  const [{ id }, userId] = await Promise.all([params, getCurrentUserId()]);
  const collection = collectionIdSchema.safeParse(id).success
    ? await getCollectionById(userId, id)
    : null;
  return { title: `${collection?.name ?? "Not found"} · DevStash` };
}

export default async function CollectionPage({
  params,
  searchParams,
}: PageProps<"/collections/[id]">) {
  const [{ id }, query, userId] = await Promise.all([params, searchParams, getCurrentUserId()]);
  if (!collectionIdSchema.safeParse(id).success) {
    notFound();
  }

  const [collection, items] = await Promise.all([
    getCollectionById(userId, id),
    getItemsByCollection(userId, id, parsePage(query.page)),
  ]);
  if (!collection) {
    notFound();
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 pb-10">
      <header className="flex items-start gap-4">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h1 className="text-3xl font-semibold tracking-tight wrap-break-word">
            {collection.name}
          </h1>
          {collection.description && (
            <p className="text-muted-foreground wrap-break-word">{collection.description}</p>
          )}
          <p className="text-sm text-muted-foreground">
            {items.total} {items.total === 1 ? "item" : "items"}
          </p>
        </div>
        <CollectionActionBar collection={collection} />
      </header>

      <ItemList items={items.rows} emptyMessage="No items in this collection yet." />
      <PageNavigation
        pathname={`/collections/${collection.id}`}
        page={items.page}
        totalPages={items.totalPages}
      />
    </div>
  );
}
