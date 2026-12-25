"use client";

import { usePathname } from "next/navigation";

import { ProBadge } from "@/components/layout/ProBadge";
import { SidebarLink } from "@/components/layout/SidebarLink";
import { SidebarSection } from "@/components/layout/SidebarSection";
import { getItemTypeIcon, getItemTypeLabel } from "@/lib/item-types";
import type { SidebarItemType } from "@/types/sidebar";

interface SidebarTypeLinksProps {
  itemTypes: SidebarItemType[];
  collapsed: boolean;
  onNavigate?: () => void;
}

export function SidebarTypeLinks({ itemTypes, collapsed, onNavigate }: SidebarTypeLinksProps) {
  const pathname = usePathname();

  return (
    <SidebarSection title="Types" collapsed={collapsed}>
      {itemTypes.map((type) => {
        const Icon = getItemTypeIcon(type.icon);
        const href = `/items/${type.slug}`;

        return (
          <SidebarLink
            key={type.id}
            href={href}
            label={getItemTypeLabel(type.slug)}
            badge={type.isPro ? <ProBadge /> : undefined}
            icon={<Icon color={type.color} />}
            trailing={type.itemCount}
            active={pathname === href}
            collapsed={collapsed}
            onNavigate={onNavigate}
          />
        );
      })}
    </SidebarSection>
  );
}
