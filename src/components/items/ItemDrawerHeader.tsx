import { ItemIcon } from "@/components/items/ItemIcon";
import { Badge } from "@/components/ui/badge";
import { SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { getItemTypeLabel } from "@/lib/item-types";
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
        <ItemIcon itemType={item.itemType} fileName={item.fileName} />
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
