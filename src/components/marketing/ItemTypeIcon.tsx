import { TypeIcon } from "@/components/shared/TypeIcon";
import { getItemTypeClasses, SYSTEM_ITEM_TYPES, type SystemItemType } from "@/lib/item-types";
import { cn } from "@/lib/utils";

export type SystemItemTypeName = SystemItemType["name"];

interface ItemTypeIconProps {
  type: SystemItemTypeName;
  className?: string;
}

// The icon of a system type in a readable version of its color.
export function ItemTypeIcon({ type, className }: ItemTypeIconProps) {
  return (
    <TypeIcon
      aria-hidden
      icon={SYSTEM_ITEM_TYPES.find(({ name }) => name === type)?.icon ?? ""}
      className={cn("size-4 shrink-0", getItemTypeClasses(type).text, className)}
    />
  );
}
