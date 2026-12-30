"use client";

import { Star } from "lucide-react";
import Link from "next/link";

import { setCollectionFavorite } from "@/actions/collections";
import { CollectionMenu } from "@/components/collections/CollectionMenu";
import { TypeIcon } from "@/components/shared/TypeIcon";
import { Card } from "@/components/ui/card";
import { useFavorite } from "@/hooks/useFavorite";
import { getItemTypeClasses } from "@/lib/item-types";
import { cn } from "@/lib/utils";
import type { DashboardCollection } from "@/types/dashboard";

interface CollectionCardProps {
  collection: DashboardCollection;
}

export function CollectionCard({ collection }: CollectionCardProps) {
  const typeClasses = getItemTypeClasses(collection.dominantType?.name ?? "");
  const { isFavorite, toggleFavorite } = useFavorite({
    isFavorite: collection.isFavorite,
    save: (next) => setCollectionFavorite(collection.id, next),
  });

  return (
    <div className="relative grid grid-cols-1">
      <Link href={`/collections/${collection.id}`} className="group rounded-xl outline-none">
        <Card
          className={cn(
            "h-full gap-1 border-l-2 px-5 py-5 transition-colors group-hover:bg-accent/40 group-focus-visible:ring-2 group-focus-visible:ring-ring",
            typeClasses.border,
          )}
        >
          {/* Leaves room for the menu button. */}
          <div className="flex items-center gap-1.5 pr-7">
            <h3 className="truncate font-medium">{collection.name}</h3>
            {isFavorite && (
              <Star className="size-3.5 shrink-0 fill-amber-400 text-amber-400" aria-label="Favorite" />
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            {collection.itemCount} {collection.itemCount === 1 ? "item" : "items"}
          </p>
          <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{collection.description}</p>
          <div className="mt-3 flex items-center gap-2">
            {collection.types.map((type) => (
              <TypeIcon
                key={type.id}
                icon={type.icon}
                className="size-4"
                color={type.color}
                aria-label={type.name}
              />
            ))}
          </div>
        </Card>
      </Link>
      {/* Next to the card's link, not inside it: buttons can't be nested in a link, and this way
          a click never opens the collection. */}
      <CollectionMenu
        collection={collection}
        isFavorite={isFavorite}
        onToggleFavorite={toggleFavorite}
        className="absolute top-4 right-3"
      />
    </div>
  );
}
