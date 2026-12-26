"use client";

import { Pin, Star } from "lucide-react";
import Link from "next/link";

import { useItemDrawer } from "@/components/items/ItemDrawerProvider";
import { Badge } from "@/components/ui/badge";
import { TypeIcon } from "@/components/shared/TypeIcon";
import { Card } from "@/components/ui/card";
import { getItemTypeClasses } from "@/lib/item-types";
import { cn } from "@/lib/utils";
import type { DashboardItem } from "@/types/dashboard";

interface ItemCardProps {
  item: DashboardItem;
}

const DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

export function ItemCard({ item }: ItemCardProps) {
  const { openItem } = useItemDrawer();
  const typeClasses = getItemTypeClasses(item.itemType?.name ?? "");

  return (
    // A real link, so the item can also be opened in a new tab.
    <Link
      href={{ query: { item: item.id } }}
      prefetch={false}
      onNavigate={(event) => {
        event.preventDefault();
        openItem(item);
      }}
      className="group rounded-xl outline-none"
    >
      <Card
        className={cn(
          "h-full flex-row items-start gap-4 border-l-2 px-5 transition-colors group-hover:bg-accent/40 group-focus-visible:ring-2 group-focus-visible:ring-ring",
          typeClasses.border,
        )}
      >
        <div className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg", typeClasses.iconBg)}>
          <TypeIcon icon={item.itemType?.icon ?? ""} className="size-4" color={item.itemType?.color} />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-center gap-1.5">
            <h3 className="truncate font-medium">{item.title}</h3>
            {item.isPinned && (
              <Pin className="size-3.5 shrink-0 text-muted-foreground" aria-label="Pinned" />
            )}
            {item.isFavorite && (
              <Star className="size-3.5 shrink-0 fill-amber-400 text-amber-400" aria-label="Favorite" />
            )}
          </div>
          <p className="truncate text-sm text-muted-foreground">{item.description}</p>
          {item.tags.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-1.5">
              {item.tags.map((tag) => (
                <Badge key={tag} variant="secondary">
                  {tag}
                </Badge>
              ))}
            </div>
          )}
        </div>
        <time dateTime={item.createdAt} className="shrink-0 text-xs text-muted-foreground">
          {DATE_FORMAT.format(new Date(item.createdAt))}
        </time>
      </Card>
    </Link>
  );
}
