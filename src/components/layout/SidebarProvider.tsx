"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";

const DESKTOP_QUERY = "(min-width: 768px)";

interface SidebarContextValue {
  collapsed: boolean;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
  toggleSidebar: () => void;
}

const SidebarContext = createContext<SidebarContextValue | null>(null);

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const toggleSidebar = useCallback(() => {
    if (window.matchMedia(DESKTOP_QUERY).matches) {
      setCollapsed((prev) => !prev);
    } else {
      setMobileOpen((prev) => !prev);
    }
  }, []);

  const value = useMemo(
    () => ({ collapsed, mobileOpen, setMobileOpen, toggleSidebar }),
    [collapsed, mobileOpen, toggleSidebar],
  );

  return (
    <SidebarContext value={value}>
      {/* Lets server components style by sidebar state with group-data-[sidebar=…]/app */}
      <div data-sidebar={collapsed ? "collapsed" : "open"} className="group/app flex h-screen">
        {children}
      </div>
    </SidebarContext>
  );
}

export function useSidebar(): SidebarContextValue {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider");
  }
  return context;
}
