import { createElement } from "react";

import { getFileTypeIcon } from "@/components/items/FileIcons";
import { TypeIcon } from "@/components/shared/TypeIcon";
import { getItemTypeClasses } from "@/lib/item-types";
import { cn } from "@/lib/utils";
import type { DashboardItemType } from "@/types/dashboard";

interface ItemCardIconProps {
  itemType: DashboardItemType | null;
  // Only for file items, which show the icon of their file type.
  fileName: string | null;
}

export function ItemCardIcon({ itemType, fileName }: ItemCardIconProps) {
  const fileTypeIcon = fileName ? getFileTypeIcon(fileName) : undefined;
  if (fileTypeIcon) {
    // Already has its own color and shape, so it fills the space of the tile below.
    return createElement(fileTypeIcon, { className: "size-10 shrink-0" });
  }

  return (
    <div
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-lg",
        getItemTypeClasses(itemType?.name ?? "").iconBg,
      )}
    >
      <TypeIcon icon={itemType?.icon ?? ""} className="size-4" color={itemType?.color} />
    </div>
  );
}
