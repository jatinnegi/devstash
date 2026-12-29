import { Pin, Star } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { DashboardItem } from "@/types/dashboard";

interface ItemCardTextProps {
  item: DashboardItem;
}

const DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

// The text of an item card and its date, for use in a flex row.
export function ItemCardText({ item }: ItemCardTextProps) {
  return (
    <>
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
    </>
  );
}
