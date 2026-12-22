import "server-only";

import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";

import { auth } from "@/auth";

// Resolves the signed-in user once per request.
export const getCurrentUserId = cache(async (): Promise<string> => {
  // Auth.js touches `crypto` before it reads the session cookie, which trips the
  // `cacheComponents` prerender check, so opt into request time first.
  await connection();

  const session = await auth();
  const userId = session?.user?.id;

  // The proxy already guards app routes; this covers anything it misses.
  if (!userId) {
    redirect("/sign-in");
  }
  return userId;
});
