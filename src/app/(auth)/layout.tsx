import Link from "next/link";
import { Suspense } from "react";

import { RedirectIfSignedIn } from "@/components/auth/RedirectIfSignedIn";
import { AppLogo } from "@/components/shared/AppLogo";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 p-6">
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      <Link href="/" className="flex items-center gap-2">
        <AppLogo />
      </Link>
      <div className="w-full max-w-sm">{children}</div>
    </div>
  );
}
