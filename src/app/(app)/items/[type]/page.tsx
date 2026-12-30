import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ImageGallery } from "@/components/items/ImageGallery";
import { ItemList } from "@/components/items/ItemList";
import { NewItemDialog } from "@/components/items/NewItemDialog";
import { PageNavigation } from "@/components/shared/PageNavigation";
import { TypeIcon } from "@/components/shared/TypeIcon";
import { getItemsByType, getItemTypeBySlug } from "@/lib/db/items";
import { getCurrentUserId } from "@/lib/db/user";
import { getSystemItemType, getItemTypeClasses, getItemTypeLabel } from "@/lib/item-types";
import { parsePage } from "@/lib/pagination";
import { cn } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/items/[type]">): Promise<Metadata> {
  const [{ type: slug }, userId] = await Promise.all([params, getCurrentUserId()]);
  const itemType = await getItemTypeBySlug(userId, slug);
  return { title: `${itemType ? getItemTypeLabel(itemType.slug) : "Not found"} · DevStash` };
}

export default async function ItemsPage({ params, searchParams }: PageProps<"/items/[type]">) {
  const [{ type: slug }, query, userId] = await Promise.all([
    params,
    searchParams,
    getCurrentUserId(),
  ]);
  const itemType = await getItemTypeBySlug(userId, slug);
  if (!itemType) {
    notFound();
  }

  const items = await getItemsByType(userId, itemType.id, parsePage(query.page));
  const systemType = getSystemItemType(itemType.slug);
  const List = systemType?.name === "image" ? ImageGallery : ItemList;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 pb-10">
      <header className="flex items-center gap-4">
        <div
          className={cn(
            "flex size-12 shrink-0 items-center justify-center rounded-lg",
            getItemTypeClasses(itemType.name).iconBg,
          )}
        >
          <TypeIcon icon={itemType.icon} className="size-5" color={itemType.color} />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h1 className="text-3xl font-semibold tracking-tight">
            {getItemTypeLabel(itemType.slug)}
          </h1>
          <p className="text-muted-foreground">
            {items.total} {items.total === 1 ? "item" : "items"}
          </p>
        </div>
        {systemType && <NewItemDialog type={systemType} />}
      </header>

      <List items={items.rows} emptyMessage={`No ${itemType.slug} yet.`} />
      <PageNavigation
        pathname={`/items/${itemType.slug}`}
        page={items.page}
        totalPages={items.totalPages}
      />
    </div>
  );
}
