import { redirect } from "next/navigation";

import { hasActiveSession } from "@/lib/db/user";

// Sends signed-in users to the dashboard. Renders nothing, so inside a Suspense boundary
// the auth forms stay in the static shell.
export async function RedirectIfSignedIn() {
  if (await hasActiveSession()) {
    redirect("/dashboard");
  }
  return null;
}
