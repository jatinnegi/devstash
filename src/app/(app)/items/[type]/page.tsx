import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ItemList } from "@/components/items/ItemList";
import { TypeIcon } from "@/components/shared/TypeIcon";
import { getItemsByType, getItemTypeBySlug } from "@/lib/db/items";
import { getCurrentUserId } from "@/lib/db/user";
import { getItemTypeClasses, getItemTypeLabel } from "@/lib/item-types";
import { cn } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/items/[type]">): Promise<Metadata> {
  const [{ type: slug }, userId] = await Promise.all([params, getCurrentUserId()]);
  const itemType = await getItemTypeBySlug(userId, slug);
  return { title: `${itemType ? getItemTypeLabel(itemType.slug) : "Not found"} · DevStash` };
}

export default async function ItemsPage({ params }: PageProps<"/items/[type]">) {
  const [{ type: slug }, userId] = await Promise.all([params, getCurrentUserId()]);
  const itemType = await getItemTypeBySlug(userId, slug);
  if (!itemType) {
    notFound();
  }

  const items = await getItemsByType(userId, itemType.id);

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
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-semibold tracking-tight">
            {getItemTypeLabel(itemType.slug)}
          </h1>
          <p className="text-muted-foreground">
            {items.length} {items.length === 1 ? "item" : "items"}
          </p>
        </div>
      </header>

      <ItemList items={items} emptyMessage={`No ${itemType.slug} yet.`} />
    </div>
  );
}
