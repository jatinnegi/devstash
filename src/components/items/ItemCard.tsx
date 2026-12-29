import { ItemCardLink } from "@/components/items/ItemCardLink";
import { ItemCardText } from "@/components/items/ItemCardText";
import { TypeIcon } from "@/components/shared/TypeIcon";
import { Card } from "@/components/ui/card";
import { getItemTypeClasses } from "@/lib/item-types";
import { cn } from "@/lib/utils";
import type { DashboardItem } from "@/types/dashboard";

interface ItemCardProps {
  item: DashboardItem;
}

export function ItemCard({ item }: ItemCardProps) {
  const typeClasses = getItemTypeClasses(item.itemType?.name ?? "");

  return (
    <ItemCardLink item={item}>
      <Card
        className={cn(
          "h-full flex-row items-start gap-4 border-l-2 px-5 transition-colors group-hover:bg-accent/40 group-focus-visible:ring-2 group-focus-visible:ring-ring",
          typeClasses.border,
        )}
      >
        <div className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg", typeClasses.iconBg)}>
          <TypeIcon icon={item.itemType?.icon ?? ""} className="size-4" color={item.itemType?.color} />
        </div>
        <ItemCardText item={item} />
      </Card>
    </ItemCardLink>
  );
}
