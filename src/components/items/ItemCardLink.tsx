"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { useItemDrawer } from "@/components/items/ItemDrawerProvider";
import { cn } from "@/lib/utils";
import type { DashboardItem } from "@/types/dashboard";

interface ItemCardLinkProps {
  item: DashboardItem;
  className?: string;
  children: ReactNode;
}

export function ItemCardLink({ item, className, children }: ItemCardLinkProps) {
  const { openItem } = useItemDrawer();

  return (
    // A real link, so the item can also be opened in a new tab.
    <Link
      href={{ query: { item: item.id } }}
      prefetch={false}
      onNavigate={(event) => {
        event.preventDefault();
        openItem(item.id, item);
      }}
      className={cn("group rounded-xl outline-none", className)}
    >
      {children}
    </Link>
  );
}
