import type { ReactNode } from "react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { FavoriteItemSort } from "@/lib/favorites";

// Items have every option, collections all except "type".
const SORT_LABELS: Record<FavoriteItemSort, string> = {
  newest: "Newest",
  oldest: "Oldest",
  "name-asc": "Name A-Z",
  "name-desc": "Name Z-A",
  type: "Type",
};

interface FavoritesSectionProps<T extends FavoriteItemSort> {
  title: string;
  count: number;
  emptyMessage: string;
  sorts: readonly T[];
  sort: T;
  onSortChange: (sort: T) => void;
  // The rows, as `li` elements.
  children: ReactNode;
}

export function FavoritesSection<T extends FavoriteItemSort>({
  title,
  count,
  emptyMessage,
  sorts,
  sort,
  onSortChange,
  children,
}: FavoritesSectionProps<T>) {
  return (
    <section className="flex flex-col font-mono">
      <div className="flex h-9 items-center justify-between gap-3 border-b px-2">
        <h2 className="text-sm font-medium">
          {title} <span className="font-normal text-muted-foreground">({count})</span>
        </h2>
        {count > 0 && (
          <Select
            items={sorts.map((value) => ({ value, label: SORT_LABELS[value] }))}
            value={sort}
            onValueChange={(value: T | null) => value !== null && onSortChange(value)}
          >
            <SelectTrigger
              size="sm"
              aria-label={`Sort ${title.toLowerCase()}`}
              className="border-transparent text-xs text-muted-foreground hover:text-foreground dark:bg-transparent"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end" alignItemWithTrigger={false} className="font-mono">
              {sorts.map((value) => (
                <SelectItem key={value} value={value} className="text-xs">
                  {SORT_LABELS[value]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>
      {count > 0 ? (
        <ul className="flex flex-col py-1">{children}</ul>
      ) : (
        <p className="px-2 py-2 text-xs text-muted-foreground">{emptyMessage}</p>
      )}
    </section>
  );
}
