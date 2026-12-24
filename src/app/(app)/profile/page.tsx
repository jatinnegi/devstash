import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { ChangePasswordDialog } from "@/components/profile/ChangePasswordDialog";
import { DeleteAccountDialog } from "@/components/profile/DeleteAccountDialog";
import { ProfileInfo } from "@/components/profile/ProfileInfo";
import { ProfileSection } from "@/components/profile/ProfileSection";
import { UsageStats } from "@/components/profile/UsageStats";
import { Card } from "@/components/ui/card";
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

      <ProfileSection title="Usage">
        <UsageStats
          items={itemStats.items}
          collections={collectionStats.collections}
          itemTypes={itemTypes}
        />
      </ProfileSection>

      {user.hasPassword && (
        <ProfileSection title="Password" description="Change the password you sign in with.">
          <div>
            <ChangePasswordDialog />
          </div>
        </ProfileSection>
      )}

      <ProfileSection
        title="Danger zone"
        description="Permanently delete your account and everything in it."
      >
        <Card className="flex-row items-center justify-between gap-4 px-5 ring-destructive/30">
          <p className="text-sm text-muted-foreground">
            Deleting your account can&apos;t be undone.
          </p>
          <DeleteAccountDialog />
        </Card>
      </ProfileSection>
    </div>
  );
}
