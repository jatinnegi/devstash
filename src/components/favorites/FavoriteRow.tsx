import type { ReactNode } from "react";

// For the link around a row.
export const FAVORITE_ROW_LINK_CLASSES =
  "block rounded-sm outline-none hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring";

interface FavoriteRowProps {
  icon: ReactNode;
  name: string;
  badge?: ReactNode;
  createdAt: string;
}

export function FavoriteRow({ icon, name, badge, createdAt }: FavoriteRowProps) {
  // UTC, like the other dates in the app.
  const date = createdAt.slice(0, 10);

  return (
    <div className="flex h-7 items-center gap-3 px-2 text-[0.8125rem]">
      {icon}
      <span className="min-w-0 flex-1 truncate">{name}</span>
      {badge}
      <time dateTime={createdAt} className="shrink-0 text-xs text-muted-foreground tabular-nums">
        {date}
      </time>
    </div>
  );
}
