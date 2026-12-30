"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { useItemDrawer } from "@/components/items/ItemDrawerProvider";
import type { DashboardItem } from "@/types/dashboard";

interface ItemCardLinkProps {
  item: DashboardItem;
  children: ReactNode;
}

export function ItemCardLink({ item, children }: ItemCardLinkProps) {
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
      className="group rounded-xl outline-none"
    >
      {children}
    </Link>
  );
}
