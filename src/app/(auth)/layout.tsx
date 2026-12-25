import Link from "next/link";
import { redirect } from "next/navigation";

import { AppLogo } from "@/components/shared/AppLogo";
import { hasActiveSession } from "@/lib/db/user";

// The session check blocks on purpose: with a Suspense boundary, signed-in users would
// briefly see the page before being redirected.
export const instant = false;

export default async function AuthLayout({ children }: LayoutProps<"/">) {
  if (await hasActiveSession()) {
    redirect("/dashboard");
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 p-6">
      <Link href="/" className="flex items-center gap-2">
        <AppLogo />
      </Link>
      <div className="w-full max-w-sm">{children}</div>
    </div>
  );
}
