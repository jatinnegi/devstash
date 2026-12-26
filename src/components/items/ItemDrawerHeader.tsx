import { TypeIcon } from "@/components/shared/TypeIcon";
import { Badge } from "@/components/ui/badge";
import { SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { getItemTypeClasses, getItemTypeLabel } from "@/lib/item-types";
import { cn } from "@/lib/utils";
import type { DashboardItem } from "@/types/dashboard";
import type { ItemDetail } from "@/types/items";

interface ItemDrawerHeaderProps {
  // The card's data until the full item has loaded; null when opened from a link.
  item: DashboardItem | null;
  detail: ItemDetail | null;
}

export function ItemDrawerHeader({ item, detail }: ItemDrawerHeaderProps) {
  return (
    <div className="flex items-start gap-3 pr-8">
      {item ? (
        <div
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-lg",
            getItemTypeClasses(item.itemType?.name ?? "").iconBg,
          )}
        >
          <TypeIcon icon={item.itemType?.icon ?? ""} className="size-4" color={item.itemType?.color} />
        </div>
      ) : (
        <Skeleton className="size-10 shrink-0 rounded-lg" />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        {item ? (
          <SheetTitle className="break-words">{item.title}</SheetTitle>
        ) : (
          <>
            <SheetTitle className="sr-only">Loading item</SheetTitle>
            <Skeleton className="h-6 w-48" />
          </>
        )}
        {detail ? (
          <div className="flex flex-wrap gap-1.5">
            <Badge variant="secondary">{getItemTypeLabel(detail.itemType.slug)}</Badge>
            {detail.language && <Badge variant="outline">{detail.language}</Badge>}
          </div>
        ) : (
          <Skeleton className="h-5 w-32" />
        )}
      </div>
    </div>
  );
}
