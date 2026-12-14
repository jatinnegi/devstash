"use client";

import { PanelLeft } from "lucide-react";

import { useSidebar } from "@/components/layout/SidebarProvider";
import { Button } from "@/components/ui/button";

export function SidebarToggle() {
  const { toggleSidebar } = useSidebar();

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggleSidebar}
      aria-label="Toggle sidebar"
    >
      <PanelLeft />
    </Button>
  );
}
