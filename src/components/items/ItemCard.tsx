import { Download } from "lucide-react";

import { CopyItemButton } from "@/components/items/CopyItemButton";
import { FavoriteItemButton } from "@/components/items/FavoriteItemButton";
import { getItemFileUrl } from "@/components/items/item-file-url";
import { ItemCardLink } from "@/components/items/ItemCardLink";
import { ItemCardText } from "@/components/items/ItemCardText";
import { ItemIcon } from "@/components/items/ItemIcon";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getItemTypeClasses } from "@/lib/item-types";
import { cn } from "@/lib/utils";
import type { DashboardItem } from "@/types/dashboard";

const ACTION_CLASSES = "absolute top-9 right-3";

interface ItemCardProps {
  item: DashboardItem;
}

export function ItemCard({ item }: ItemCardProps) {
  const typeClasses = getItemTypeClasses(item.itemType?.name ?? "");
  // Images keep the regular card, so this is only set for file items.
  const fileName = item.itemType?.name === "file" ? item.fileName : null;
  // Files and images have no text to copy.
  const canCopy = item.fileName === null;
  const hasSecondAction = canCopy || fileName !== null;

  return (
    <div className="relative grid grid-cols-1">
      <ItemCardLink item={item}>
        <Card
          className={cn(
            "h-full flex-row items-start gap-4 border-l-2 px-5 transition-colors group-hover:bg-accent/40 group-focus-visible:ring-2 group-focus-visible:ring-ring",
            typeClasses.border,
          )}
        >
          <ItemIcon itemType={item.itemType} fileName={fileName} />
          <ItemCardText item={item} fileSize={fileName ? item.fileSize : null} />
        </Card>
      </ItemCardLink>
      {/* Next to the card's link, not inside it: links and buttons can't be nested in a link, and
          this way a click never opens the drawer. They sit in the empty space below the date,
          with the star on the right for images, which have no other button. */}
      <FavoriteItemButton
        item={item}
        className={cn(ACTION_CLASSES, hasSecondAction && "right-10")}
      />
      {fileName && (
        <a
          href={getItemFileUrl(item.id)}
          download
          aria-label={`Download ${fileName}`}
          className={cn(
            buttonVariants({ variant: "ghost", size: "icon-sm" }),
            ACTION_CLASSES,
            "text-muted-foreground",
          )}
        >
          <Download />
        </a>
      )}
      {canCopy && (
        <CopyItemButton itemId={item.id} title={item.title} className={ACTION_CLASSES} />
      )}
    </div>
  );
}
