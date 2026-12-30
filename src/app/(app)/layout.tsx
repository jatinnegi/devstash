import { unstable_rethrow } from "next/navigation";
import { Suspense } from "react";

import { CollectionOptionsProvider } from "@/components/collections/CollectionOptionsProvider";
import { EditorPreferencesProvider } from "@/components/editor/EditorPreferencesContext";
import { ItemDrawerProvider } from "@/components/items/ItemDrawerProvider";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { SidebarProvider } from "@/components/layout/SidebarProvider";
import { SidebarSkeleton } from "@/components/layout/SidebarSkeleton";
import { TopBar } from "@/components/layout/TopBar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getCollectionOptions } from "@/lib/db/collections";
import { getSearchItems } from "@/lib/db/search";
import { getCurrentUserId, getEditorPreferences } from "@/lib/db/user";

// Null if the data can't be loaded, so that the page and the item forms still work.
async function loadOrNull<T>(load: (userId: string) => Promise<T>): Promise<T | null> {
  try {
    return await load(await getCurrentUserId());
  } catch (error) {
    // Lets Next.js handle its own errors, such as the redirect to the sign-in page.
    unstable_rethrow(error);
    console.error(`Loading the app layout data failed (${load.name})`, error);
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
        {/* Not awaited, so the page doesn't wait for data that only the forms, the search and the editor need. */}
        <CollectionOptionsProvider optionsPromise={loadOrNull(getCollectionOptions)}>
          <EditorPreferencesProvider preferencesPromise={loadOrNull(getEditorPreferences)}>
            <ItemDrawerProvider>
              <div className="flex min-w-0 flex-1 flex-col">
                <TopBar searchItemsPromise={loadOrNull(getSearchItems)} />
                <main className="flex-1 overflow-y-auto p-6">{children}</main>
              </div>
            </ItemDrawerProvider>
          </EditorPreferencesProvider>
        </CollectionOptionsProvider>
      </SidebarProvider>
    </TooltipProvider>
  );
}
