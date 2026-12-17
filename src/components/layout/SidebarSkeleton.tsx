"use client";

import { useSidebar } from "@/components/layout/SidebarProvider";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const TYPE_ROW_COUNT = 7;
const COLLECTION_ROW_COUNT = 5;

export function SidebarSkeleton() {
  const { collapsed } = useSidebar();

  return (
    <aside
      aria-busy="true"
      className={cn(
        "hidden shrink-0 flex-col gap-2 overflow-hidden border-r border-sidebar-border bg-sidebar px-3 py-3 md:flex",
        collapsed ? "w-16 items-center px-2" : "w-64",
      )}
    >
      <Skeleton className={cn("mb-4 h-8", collapsed ? "w-8" : "w-32")} />
      {Array.from({ length: TYPE_ROW_COUNT }, (_, i) => (
        <Skeleton key={i} className={cn("h-7", collapsed ? "w-8" : "w-full")} />
      ))}
      {!collapsed && (
        <>
          <Skeleton className="mt-4 h-4 w-24" />
          {Array.from({ length: COLLECTION_ROW_COUNT }, (_, i) => (
            <Skeleton key={i} className="h-7 w-full" />
          ))}
        </>
      )}
    </aside>
  );
}
