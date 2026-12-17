import { Sidebar } from "@/components/layout/Sidebar";
import { getSidebarCollections } from "@/lib/db/collections";
import { getItemTypesWithCounts } from "@/lib/db/items";
import { getCurrentUserId } from "@/lib/db/user";
import { currentUser } from "@/lib/mock-data";

// Server wrapper: loads the sidebar data and hands it to the client Sidebar.
export async function AppSidebar() {
  const userId = await getCurrentUserId();
  const [itemTypes, collections] = await Promise.all([
    getItemTypesWithCounts(userId),
    getSidebarCollections(userId),
  ]);

  return (
    <Sidebar
      data={{
        itemTypes,
        favoriteCollections: collections.favorites,
        recentCollections: collections.recent,
        user: currentUser,
      }}
    />
  );
}
