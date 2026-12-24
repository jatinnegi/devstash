import "server-only";

import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";

import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import type { ProfileUser } from "@/types/profile";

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

// True when signed in as a user that still exists; a session can outlive a deleted account.
export async function hasActiveSession(): Promise<boolean> {
  // Same reason as in `getCurrentUserId`.
  await connection();

  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return false;
  }
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
  return user !== null;
}

// Account details for the profile page; null if the user was deleted since signing in.
export async function getProfileUser(userId: string): Promise<ProfileUser | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { name: true, email: true, image: true, password: true, createdAt: true },
  });
  if (!user) {
    return null;
  }

  const { password, createdAt, ...rest } = user;
  // Only email/password accounts have a password; GitHub-only accounts don't.
  return { ...rest, hasPassword: password !== null, createdAt: createdAt.toISOString() };
}
