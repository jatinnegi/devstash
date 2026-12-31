import { redirect } from "next/navigation";

import { MarketingNav } from "@/components/marketing/MarketingNav";
import { hasActiveSession } from "@/lib/db/user";

// The session check blocks on purpose: with a Suspense boundary, signed-in users would
// briefly see the page before being redirected.
export const instant = false;

export default async function AuthLayout({ children }: LayoutProps<"/">) {
  if (await hasActiveSession()) {
    redirect("/dashboard");
  }

  return (
    <>
      <MarketingNav />
      {/* The top padding is the height of the fixed navigation (4rem) plus the regular 1.5rem. */}
      <main className="flex min-h-screen flex-col items-center justify-center p-6 pt-22">
        <div className="w-full max-w-sm">{children}</div>
      </main>
    </>
  );
}
