import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { ProfileInfo } from "@/components/profile/ProfileInfo";
import { UsageStats } from "@/components/profile/UsageStats";
import { PageSection } from "@/components/shared/PageSection";
import { getCollectionStats } from "@/lib/db/collections";
import { getItemStats, getItemTypesWithCounts } from "@/lib/db/items";
import { getCurrentUserId, getProfileUser } from "@/lib/db/user";

export const metadata: Metadata = { title: "Profile · DevStash" };

export default async function ProfilePage() {
  const userId = await getCurrentUserId();
  const [user, itemStats, collectionStats, itemTypes] = await Promise.all([
    getProfileUser(userId),
    getItemStats(userId),
    getCollectionStats(userId),
    getItemTypesWithCounts(userId),
  ]);
  // The session can outlive a deleted account.
  if (!user) {
    redirect("/sign-in");
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-10 pb-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight">Profile</h1>
        <p className="text-muted-foreground">Your account and usage</p>
      </header>

      <ProfileInfo user={user} />

      <PageSection title="Usage">
        <UsageStats
          items={itemStats.items}
          collections={collectionStats.collections}
          itemTypes={itemTypes}
        />
      </PageSection>
    </div>
  );
}
