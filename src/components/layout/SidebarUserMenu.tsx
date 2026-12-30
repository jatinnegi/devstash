"use client";

import { ChevronsUpDown, LogOut, Settings, User } from "lucide-react";
import Link from "next/link";
import { useTransition } from "react";

import { signOutUser } from "@/actions/auth";
import { UserAvatar } from "@/components/shared/UserAvatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { SidebarUser } from "@/types/sidebar";

interface SidebarUserMenuProps {
  user: SidebarUser;
  collapsed: boolean;
  onNavigate?: () => void;
}

export function SidebarUserMenu({ user, collapsed, onNavigate }: SidebarUserMenuProps) {
  const [isSigningOut, startSignOut] = useTransition();
  const displayName = user.name ?? user.email ?? "Account";

  return (
    <div className={cn("shrink-0 border-t border-sidebar-border p-2", collapsed && "px-0")}>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label="Open user menu"
          className={cn(
            "flex w-full items-center gap-3 rounded-lg p-2 text-left transition-colors outline-none hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-popup-open:bg-sidebar-accent",
            collapsed && "justify-center",
          )}
        >
          <UserAvatar name={user.name} image={user.image} />
          {!collapsed && (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{displayName}</span>
                {user.email && (
                  <span className="block truncate text-xs text-muted-foreground">
                    {user.email}
                  </span>
                )}
              </span>
              <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
            </>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="start" className="w-56">
          <DropdownMenuItem render={<Link href="/profile" />} onClick={onNavigate}>
            <User />
            Profile
          </DropdownMenuItem>
          <DropdownMenuItem render={<Link href="/settings" />} onClick={onNavigate}>
            <Settings />
            Settings
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            disabled={isSigningOut}
            onClick={() => startSignOut(() => signOutUser())}
          >
            <LogOut />
            {isSigningOut ? "Signing out…" : "Sign out"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
