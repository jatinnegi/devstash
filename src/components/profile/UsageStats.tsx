import { Folders, Layers } from "lucide-react";

import { TypeIcon } from "@/components/shared/TypeIcon";
import { Card } from "@/components/ui/card";
import { getItemTypeClasses } from "@/lib/item-types";
import { cn } from "@/lib/utils";
import type { SidebarItemType } from "@/types/sidebar";

interface UsageStatsProps {
  items: number;
  collections: number;
  itemTypes: SidebarItemType[];
}

function toLabel(slug: string): string {
  return slug.charAt(0).toUpperCase() + slug.slice(1);
}

export function UsageStats({ items, collections, itemTypes }: UsageStatsProps) {
  const totals = [
    { label: "Total items", value: items, icon: Layers },
    { label: "Total collections", value: collections, icon: Folders },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-4">
        {totals.map(({ label, value, icon: Icon }) => (
          <Card key={label} className="gap-2 px-4">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-sm">{label}</span>
              <Icon className="size-4" />
            </div>
            <p className="text-2xl font-semibold tabular-nums">{value}</p>
          </Card>
        ))}
      </div>

      <Card className="gap-0 py-0">
        <ul className="divide-y">
          {itemTypes.map((type) => (
            <li key={type.id} className="flex items-center gap-3 px-4 py-3">
              <span
                className={cn(
                  "flex size-8 items-center justify-center rounded-lg",
                  getItemTypeClasses(type.name).iconBg,
                )}
              >
                <TypeIcon icon={type.icon} className="size-4" color={type.color} />
              </span>
              <span className="flex-1 text-sm">{toLabel(type.slug)}</span>
              <span className="text-sm font-medium tabular-nums">{type.itemCount}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
