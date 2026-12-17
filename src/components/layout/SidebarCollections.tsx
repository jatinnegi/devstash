"use client";

import { Circle, Star } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { SidebarLink } from "@/components/layout/SidebarLink";
import { SidebarGroupLabel, SidebarSection } from "@/components/layout/SidebarSection";
import type { SidebarCollection } from "@/types/sidebar";

interface SidebarCollectionsProps {
  favoriteCollections: SidebarCollection[];
  recentCollections: SidebarCollection[];
  onNavigate?: () => void;
}

// Dot in the color of the collection's most-used item type.
function TypeDot({ color }: { color: string | null }) {
  if (!color) {
    return <Circle className="size-2.5! fill-muted-foreground text-muted-foreground" />;
  }
  return <Circle fill={color} color={color} className="size-2.5!" />;
}

export function SidebarCollections({
  favoriteCollections,
  recentCollections,
  onNavigate,
}: SidebarCollectionsProps) {
  const pathname = usePathname();

  const renderLink = (collection: SidebarCollection, icon: React.ReactNode) => {
    const href = `/collections/${collection.id}`;
    return (
      <SidebarLink
        key={collection.id}
        href={href}
        label={collection.name}
        icon={icon}
        trailing={collection.itemCount}
        active={pathname === href}
        onNavigate={onNavigate}
      />
    );
  };

  return (
    <SidebarSection title="Collections" collapsed={false}>
      {favoriteCollections.length > 0 && (
        <>
          <SidebarGroupLabel>Favorites</SidebarGroupLabel>
          {favoriteCollections.map((collection) =>
            renderLink(
              collection,
              <Star className="fill-amber-400 text-amber-400" aria-label="Favorite" />,
            ),
          )}
        </>
      )}
      {recentCollections.length > 0 && (
        <>
          <SidebarGroupLabel>Recent</SidebarGroupLabel>
          {recentCollections.map((collection) =>
            renderLink(collection, <TypeDot color={collection.color} />),
          )}
        </>
      )}
      <Link
        href="/collections"
        onClick={onNavigate}
        className="mt-1 px-2.5 py-1.5 text-xs text-muted-foreground transition-colors hover:text-sidebar-foreground"
      >
        View all collections
      </Link>
    </SidebarSection>
  );
}
