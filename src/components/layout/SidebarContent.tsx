"use client";

import { Layers } from "lucide-react";
import Link from "next/link";

import { SidebarCollections } from "@/components/layout/SidebarCollections";
import { SidebarTypeLinks } from "@/components/layout/SidebarTypeLinks";
import { SidebarUserMenu } from "@/components/layout/SidebarUserMenu";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import type { SidebarData } from "@/types/sidebar";

interface SidebarContentProps {
  data: SidebarData;
  collapsed?: boolean;
  onNavigate?: () => void;
}

export function SidebarContent({ data, collapsed = false, onNavigate }: SidebarContentProps) {
  return (
    <div className="flex h-full flex-col">
      <Link
        href="/dashboard"
        onClick={onNavigate}
        className={cn(
          "flex h-14 shrink-0 items-center gap-2 px-4",
          collapsed && "justify-center px-0",
        )}
      >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-indigo-500 to-violet-500 text-white">
          <Layers className="size-4" />
        </span>
        {!collapsed && (
          <span className="text-lg font-semibold tracking-tight">DevStash</span>
        )}
      </Link>

      <nav
        aria-label="Sidebar"
        className={cn(
          "flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-3 py-3",
          collapsed && "px-2",
        )}
      >
        <SidebarTypeLinks
          itemTypes={data.itemTypes}
          collapsed={collapsed}
          onNavigate={onNavigate}
        />
        {!collapsed && (
          <>
            <Separator />
            <SidebarCollections
              favoriteCollections={data.favoriteCollections}
              recentCollections={data.recentCollections}
              onNavigate={onNavigate}
            />
          </>
        )}
      </nav>

      <SidebarUserMenu user={data.user} collapsed={collapsed} onNavigate={onNavigate} />
    </div>
  );
}
