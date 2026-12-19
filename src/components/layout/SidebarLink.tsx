"use client";

import Link from "next/link";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface SidebarLinkProps {
  href: string;
  label: string;
  icon: React.ReactNode;
  badge?: React.ReactNode;
  trailing?: React.ReactNode;
  active?: boolean;
  collapsed?: boolean;
  onNavigate?: () => void;
}

export function SidebarLink({
  href,
  label,
  icon,
  badge,
  trailing,
  active = false,
  collapsed = false,
  onNavigate,
}: SidebarLinkProps) {
  const link = (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? label : undefined}
      className={cn(
        "flex h-9 items-center gap-3 rounded-md px-2.5 text-sm text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
        active && "bg-sidebar-accent font-medium text-sidebar-accent-foreground",
        collapsed && "justify-center px-0",
      )}
    >
      <span className="flex size-4 shrink-0 items-center justify-center [&_svg]:size-4">
        {icon}
      </span>
      {!collapsed && (
        <>
          <span className="truncate">{label}</span>
          {badge}
          {trailing != null && (
            <span className="ml-auto flex items-center text-xs text-muted-foreground tabular-nums">
              {trailing}
            </span>
          )}
        </>
      )}
    </Link>
  );

  if (!collapsed) return link;

  return (
    <Tooltip>
      <TooltipTrigger render={link} />
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}
