import { auth } from "@/auth";
import { Sidebar } from "@/components/layout/Sidebar";
import { getSidebarCollections } from "@/lib/db/collections";
import { getItemTypesWithCounts } from "@/lib/db/items";
import { getCurrentUserId } from "@/lib/db/user";

// Server wrapper: loads the sidebar data and hands it to the client Sidebar.
export async function AppSidebar() {
  const userId = await getCurrentUserId();
  const [itemTypes, collections, session] = await Promise.all([
    getItemTypesWithCounts(userId),
    getSidebarCollections(userId),
    auth(),
  ]);

  return (
    <Sidebar
      data={{
        itemTypes,
        favoriteCollections: collections.favorites,
        recentCollections: collections.recent,
        user: {
          name: session?.user?.name ?? null,
          email: session?.user?.email ?? null,
          image: session?.user?.image ?? null,
        },
      }}
    />
  );
}
