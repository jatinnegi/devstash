"use client";

import { Settings } from "lucide-react";
import Link from "next/link";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { SidebarUser } from "@/types/sidebar";

interface SidebarUserMenuProps {
  user: SidebarUser;
  collapsed: boolean;
  onNavigate?: () => void;
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function SidebarUserMenu({ user, collapsed, onNavigate }: SidebarUserMenuProps) {
  return (
    <div
      className={cn(
        "flex shrink-0 items-center gap-3 border-t border-sidebar-border p-3",
        collapsed && "justify-center px-0",
      )}
    >
      <Avatar>
        {user.image && <AvatarImage src={user.image} alt={user.name} />}
        <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
      </Avatar>
      {!collapsed && (
        <>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          </div>
          <Link
            href="/settings"
            onClick={onNavigate}
            aria-label="Settings"
            className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
          >
            <Settings />
          </Link>
        </>
      )}
    </div>
  );
}
