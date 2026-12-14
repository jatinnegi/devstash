"use client";

import { ChevronDown } from "lucide-react";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

interface SidebarSectionProps {
  title: string;
  collapsed: boolean;
  children: React.ReactNode;
}

export function SidebarSection({ title, collapsed, children }: SidebarSectionProps) {
  if (collapsed) {
    return <div className="flex flex-col gap-0.5">{children}</div>;
  }

  return (
    <Collapsible defaultOpen>
      <CollapsibleTrigger className="group mb-1 flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-sidebar-foreground">
        {title}
        <ChevronDown className="size-3.5 -rotate-90 transition-transform group-data-panel-open:rotate-0" />
      </CollapsibleTrigger>
      <CollapsibleContent className="flex flex-col gap-0.5">
        {children}
      </CollapsibleContent>
    </Collapsible>
  );
}

export function SidebarGroupLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-2 mb-1 px-2.5 text-[11px] font-medium tracking-wider text-muted-foreground/70 uppercase">
      {children}
    </p>
  );
}
