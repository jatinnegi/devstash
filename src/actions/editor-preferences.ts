"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import type { EditorPreferences } from "@/lib/editor-preferences";
import { editorPreferencesSchema } from "@/lib/validations/editor-preferences";

export type UpdateEditorPreferencesResult =
  | { success: true; data: EditorPreferences }
  | { success: false; error: string };

// Replaces all of the user's editor preferences.
export async function updateEditorPreferences(
  input: EditorPreferences,
): Promise<UpdateEditorPreferencesResult> {
  // Not `getCurrentUserId()`, which redirects to the sign-in page instead of returning an error.
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return { success: false, error: "You're signed out. Sign in again to save your preferences." };
  }

  const parsed = editorPreferencesSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: "These editor preferences aren't valid." };
  }

  try {
    await prisma.user.update({
      where: { id: userId },
      data: { editorPreferences: parsed.data },
      select: { id: true },
    });
    return { success: true, data: parsed.data };
  } catch (error) {
    console.error("Saving the editor preferences failed", error);
    return { success: false, error: "Could not save your preferences. Please try again." };
  }
}
