"use client";

import { Folder, Star } from "lucide-react";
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

export function SidebarCollections({
  favoriteCollections,
  recentCollections,
  onNavigate,
}: SidebarCollectionsProps) {
  const pathname = usePathname();

  const renderLink = (collection: SidebarCollection) => {
    const href = `/collections/${collection.id}`;
    return (
      <SidebarLink
        key={collection.id}
        href={href}
        label={collection.name}
        icon={<Folder className="text-muted-foreground" />}
        trailing={
          collection.isFavorite ? (
            <Star className="size-3.5 fill-amber-400 text-amber-400" aria-label="Favorite" />
          ) : (
            collection.itemCount
          )
        }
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
          {favoriteCollections.map(renderLink)}
        </>
      )}
      {recentCollections.length > 0 && (
        <>
          <SidebarGroupLabel>Recent</SidebarGroupLabel>
          {recentCollections.map(renderLink)}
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
