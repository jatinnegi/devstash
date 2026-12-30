import "server-only";

import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";

import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import type { EditorPreferences } from "@/lib/editor-preferences";
import { parseSavedEditorPreferences } from "@/lib/validations/editor-preferences";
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

// `auth()` already rejects revoked sessions and deleted users (see `jwt` in `src/auth.ts`).
export async function hasActiveSession(): Promise<boolean> {
  // Same reason as in `getCurrentUserId`.
  await connection();

  const session = await auth();
  return Boolean(session?.user?.id);
}

export async function getUserPlan(userId: string): Promise<{ isPro: boolean }> {
  return prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { isPro: true } });
}

// The defaults if the user hasn't changed anything.
export async function getEditorPreferences(userId: string): Promise<EditorPreferences> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { editorPreferences: true },
  });
  return parseSavedEditorPreferences(user?.editorPreferences);
}

// Account details for the profile and settings pages; null if the user was deleted since signing in.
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
