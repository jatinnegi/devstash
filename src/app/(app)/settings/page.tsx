import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { BillingSection } from "@/components/settings/BillingSection";
import { ChangePasswordDialog } from "@/components/settings/ChangePasswordDialog";
import { DeleteAccountDialog } from "@/components/settings/DeleteAccountDialog";
import { EditorPreferencesForm } from "@/components/settings/EditorPreferencesForm";
import { ThemePicker } from "@/components/settings/ThemePicker";
import { PageSection } from "@/components/shared/PageSection";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUserId, getProfileUser } from "@/lib/db/user";

export const metadata: Metadata = { title: "Settings · DevStash" };

export default async function SettingsPage({ searchParams }: PageProps<"/settings">) {
  const [userId, query] = await Promise.all([getCurrentUserId(), searchParams]);
  const user = await getProfileUser(userId);
  // The session can outlive a deleted account.
  if (!user) {
    redirect("/sign-in");
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-10 pb-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">Manage your preferences and account</p>
      </header>

      <PageSection title="Theme" description="Choose how DevStash looks on this device.">
        <ThemePicker />
      </PageSection>

      <PageSection
        title="Editor"
        description="How code is shown in snippets and commands. Changes are saved to your account."
      >
        <Suspense fallback={<Skeleton className="h-88 rounded-xl" />}>
          <EditorPreferencesForm />
        </Suspense>
      </PageSection>

      <PageSection title="Billing" description="Your plan and payment details.">
        <Suspense fallback={<Skeleton className="h-20 rounded-xl" />}>
          <BillingSection userId={userId} checkoutDone={query.checkout === "success"} />
        </Suspense>
      </PageSection>

      {user.hasPassword && (
        <PageSection title="Password" description="Change the password you sign in with.">
          <div>
            <ChangePasswordDialog />
          </div>
        </PageSection>
      )}

      <PageSection
        title="Danger zone"
        description="Permanently delete your account and everything in it."
      >
        <Card className="flex-row items-center justify-between gap-4 px-5 ring-destructive/30">
          <p className="text-sm text-muted-foreground">
            Deleting your account can&apos;t be undone.
          </p>
          <DeleteAccountDialog />
        </Card>
      </PageSection>
    </div>
  );
}
