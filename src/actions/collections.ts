"use server";

import * as z from "zod";

import { auth } from "@/auth";
import {
  createCollection as createCollectionInDb,
  deleteCollection as deleteCollectionInDb,
  updateCollection as updateCollectionInDb,
} from "@/lib/db/collections";
import {
  collectionIdSchema,
  createCollectionSchema,
  updateCollectionSchema,
  type CreateCollectionInput,
  type UpdateCollectionInput,
} from "@/lib/validations/collections";
import type { CollectionSummary } from "@/types/collections";

// Creating and editing have the same fields.
export type CollectionFieldErrors = Partial<Record<keyof CreateCollectionInput, string[]>>;

export type SaveCollectionResult =
  | { success: true; data: CollectionSummary }
  | { success: false; error: string; fieldErrors?: CollectionFieldErrors };

export type DeleteCollectionResult =
  | { success: true; data: { id: string } }
  | { success: false; error: string };

const NOT_FOUND = {
  success: false,
  error: "Collection not found. It may have been deleted.",
} as const;

function invalidFields(fieldErrors: CollectionFieldErrors) {
  return { success: false, error: "Check the highlighted fields.", fieldErrors } as const;
}

export async function createCollection(input: CreateCollectionInput): Promise<SaveCollectionResult> {
  // Not `getCurrentUserId()`, which redirects to the sign-in page and would lose the text.
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return { success: false, error: "You're signed out. Sign in again to create this collection." };
  }

  const parsed = createCollectionSchema.safeParse(input);
  if (!parsed.success) {
    return invalidFields(z.flattenError(parsed.error).fieldErrors);
  }

  try {
    return { success: true, data: await createCollectionInDb(userId, parsed.data) };
  } catch (error) {
    console.error("Creating the collection failed", error);
    return { success: false, error: "Could not create the collection. Please try again." };
  }
}

export async function updateCollection(
  collectionId: string,
  input: UpdateCollectionInput,
): Promise<SaveCollectionResult> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return { success: false, error: "You're signed out. Sign in again to save your changes." };
  }

  const parsedId = collectionIdSchema.safeParse(collectionId);
  if (!parsedId.success) {
    return NOT_FOUND;
  }
  const parsed = updateCollectionSchema.safeParse(input);
  if (!parsed.success) {
    return invalidFields(z.flattenError(parsed.error).fieldErrors);
  }

  try {
    const collection = await updateCollectionInDb(userId, parsedId.data, parsed.data);
    return collection ? { success: true, data: collection } : NOT_FOUND;
  } catch (error) {
    console.error("Updating the collection failed", error);
    return { success: false, error: "Could not save your changes. Please try again." };
  }
}

// The collection's items are kept.
export async function deleteCollection(collectionId: string): Promise<DeleteCollectionResult> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return { success: false, error: "You're signed out. Sign in again to delete this collection." };
  }

  const parsedId = collectionIdSchema.safeParse(collectionId);
  if (!parsedId.success) {
    return NOT_FOUND;
  }

  try {
    const deleted = await deleteCollectionInDb(userId, parsedId.data);
    return deleted ? { success: true, data: { id: parsedId.data } } : NOT_FOUND;
  } catch (error) {
    console.error("Deleting the collection failed", error);
    return { success: false, error: "Could not delete the collection. Please try again." };
  }
}
