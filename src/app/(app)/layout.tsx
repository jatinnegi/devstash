import { Sidebar } from "@/components/layout/Sidebar";
import { SidebarProvider } from "@/components/layout/SidebarProvider";
import { TopBar } from "@/components/layout/TopBar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { collections, currentUser, itemTypes } from "@/lib/mock-data";
import type { SidebarData } from "@/types/sidebar";

const RECENT_COLLECTIONS_LIMIT = 5;

function getSidebarData(): SidebarData {
  const byRecent = [...collections].sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt),
  );

  return {
    itemTypes,
    favoriteCollections: byRecent.filter((c) => c.isFavorite),
    recentCollections: byRecent
      .filter((c) => !c.isFavorite)
      .slice(0, RECENT_COLLECTIONS_LIMIT),
    user: currentUser,
  };
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <TooltipProvider>
      <SidebarProvider>
        <div className="flex h-screen">
          <Sidebar data={getSidebarData()} />
          <div className="flex min-w-0 flex-1 flex-col">
            <TopBar />
            <main className="flex-1 overflow-y-auto p-6">{children}</main>
          </div>
        </div>
      </SidebarProvider>
    </TooltipProvider>
  );
}
