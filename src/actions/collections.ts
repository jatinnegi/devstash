"use server";

import * as z from "zod";

import { auth } from "@/auth";
import { createCollection as createCollectionInDb } from "@/lib/db/collections";
import { createCollectionSchema, type CreateCollectionInput } from "@/lib/validations/collections";
import type { CollectionSummary } from "@/types/collections";

export type CreateCollectionFieldErrors = Partial<Record<keyof CreateCollectionInput, string[]>>;

export type CreateCollectionResult =
  | { success: true; data: CollectionSummary }
  | { success: false; error: string; fieldErrors?: CreateCollectionFieldErrors };

export async function createCollection(
  input: CreateCollectionInput,
): Promise<CreateCollectionResult> {
  // Not `getCurrentUserId()`, which redirects to the sign-in page and would lose the text.
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return { success: false, error: "You're signed out. Sign in again to create this collection." };
  }

  const parsed = createCollectionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Check the highlighted fields.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  try {
    return { success: true, data: await createCollectionInDb(userId, parsed.data) };
  } catch (error) {
    console.error("Creating the collection failed", error);
    return { success: false, error: "Could not create the collection. Please try again." };
  }
}
