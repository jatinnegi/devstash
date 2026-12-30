import { unstable_rethrow } from "next/navigation";
import { Suspense } from "react";

import { CollectionOptionsProvider } from "@/components/collections/CollectionOptionsProvider";
import { ItemDrawerProvider } from "@/components/items/ItemDrawerProvider";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { SidebarProvider } from "@/components/layout/SidebarProvider";
import { SidebarSkeleton } from "@/components/layout/SidebarSkeleton";
import { TopBar } from "@/components/layout/TopBar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getCollectionOptions } from "@/lib/db/collections";
import { getCurrentUserId } from "@/lib/db/user";
import type { CollectionSummary } from "@/types/collections";

// Null if they can't be loaded, so that the item forms still work.
async function loadCollectionOptions(): Promise<CollectionSummary[] | null> {
  try {
    return await getCollectionOptions(await getCurrentUserId());
  } catch (error) {
    // Lets Next.js handle its own errors, such as the redirect to the sign-in page.
    unstable_rethrow(error);
    console.error("Loading the collection options failed", error);
    return null;
  }
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <TooltipProvider>
      <SidebarProvider>
        <Suspense fallback={<SidebarSkeleton />}>
          <AppSidebar />
        </Suspense>
        {/* Not awaited, so the page doesn't wait for a list that only the item forms need. */}
        <CollectionOptionsProvider optionsPromise={loadCollectionOptions()}>
          <div className="flex min-w-0 flex-1 flex-col">
            <TopBar />
            <main className="flex-1 overflow-y-auto p-6">
              <ItemDrawerProvider>{children}</ItemDrawerProvider>
            </main>
          </div>
        </CollectionOptionsProvider>
      </SidebarProvider>
    </TooltipProvider>
  );
}
