"use server";

import * as z from "zod";

import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import {
  createItem as createItemInDb,
  getItemKind,
  updateItem as updateItemInDb,
} from "@/lib/db/items";
import { CREATABLE_ITEM_TYPES, getItemTypeFields } from "@/lib/item-types";
import {
  createItemSchema,
  itemIdSchema,
  updateItemSchema,
  type CreateItemInput,
  type UpdateItemData,
  type UpdateItemInput,
} from "@/lib/validations/items";
import type { ItemDetail, ItemKind } from "@/types/items";

export type UpdateItemFieldErrors = Partial<Record<keyof UpdateItemInput, string[]>>;

export type CreateItemFieldErrors = Partial<Record<keyof CreateItemInput, string[]>>;

export type CreateItemResult =
  | { success: true; data: ItemDetail }
  | { success: false; error: string; fieldErrors?: CreateItemFieldErrors };

export type UpdateItemResult =
  | { success: true; data: ItemDetail }
  | { success: false; error: string; fieldErrors?: UpdateItemFieldErrors };

export type DeleteItemResult =
  | { success: true; data: { id: string } }
  | { success: false; error: string };

const NOT_FOUND = {
  success: false,
  error: "Item not found. It may have been deleted.",
} as const;

function invalidFields<T>(fieldErrors: T) {
  return { success: false, error: "Check the highlighted fields.", fieldErrors } as const;
}

// Text items must have content and links a URL.
function getMissingFieldErrors(kind: ItemKind, data: UpdateItemData): UpdateItemFieldErrors | null {
  const fields = getItemTypeFields(kind);
  if (fields.content && data.content === null) {
    return { content: ["Content is required"] };
  }
  if (fields.url && data.url === null) {
    return { url: ["URL is required"] };
  }
  return null;
}

// Drops fields the item's type doesn't have, so they stay unchanged.
function pickTypeFields(kind: ItemKind, data: UpdateItemData): UpdateItemData {
  const fields = getItemTypeFields(kind);
  return {
    title: data.title,
    description: data.description,
    tags: data.tags,
    content: fields.content ? data.content : undefined,
    language: fields.language ? data.language : undefined,
    url: fields.url ? data.url : undefined,
  };
}

export async function createItem(input: CreateItemInput): Promise<CreateItemResult> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return { success: false, error: "You're signed out. Sign in again to create this item." };
  }

  const parsed = createItemSchema.safeParse(input);
  if (!parsed.success) {
    return invalidFields(z.flattenError(parsed.error).fieldErrors);
  }
  const { type, content = null, url = null, ...rest } = parsed.data;
  const data = { ...rest, content, url };

  try {
    // The schema only accepts the names in this list.
    const { contentType } = CREATABLE_ITEM_TYPES.find(({ name }) => name === type)!;
    const kind = { contentType, typeName: type };
    const missing = getMissingFieldErrors(kind, data);
    if (missing) {
      return invalidFields(missing);
    }

    const item = await createItemInDb(userId, kind, pickTypeFields(kind, data));
    return { success: true, data: item };
  } catch (error) {
    console.error("Creating the item failed", error);
    return { success: false, error: "Could not create the item. Please try again." };
  }
}

export async function updateItem(
  itemId: string,
  input: UpdateItemInput,
): Promise<UpdateItemResult> {
  // Not `getCurrentUserId()`, which redirects to the sign-in page and would lose the edits.
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return { success: false, error: "You're signed out. Sign in again to save your changes." };
  }

  const parsedId = itemIdSchema.safeParse(itemId);
  if (!parsedId.success) {
    return NOT_FOUND;
  }
  const parsed = updateItemSchema.safeParse(input);
  if (!parsed.success) {
    return invalidFields(z.flattenError(parsed.error).fieldErrors);
  }

  try {
    const kind = await getItemKind(userId, parsedId.data);
    if (!kind) {
      return NOT_FOUND;
    }
    const missing = getMissingFieldErrors(kind, parsed.data);
    if (missing) {
      return invalidFields(missing);
    }

    const item = await updateItemInDb(userId, parsedId.data, pickTypeFields(kind, parsed.data));
    return item ? { success: true, data: item } : NOT_FOUND;
  } catch (error) {
    console.error("Updating the item failed", error);
    return { success: false, error: "Could not save your changes. Please try again." };
  }
}

export async function deleteItem(itemId: string): Promise<DeleteItemResult> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return { success: false, error: "You're signed out. Sign in again to delete this item." };
  }

  const parsedId = itemIdSchema.safeParse(itemId);
  if (!parsedId.success) {
    return NOT_FOUND;
  }

  try {
    // `deleteMany` reports a missing item as a count of 0 instead of throwing.
    const { count } = await prisma.item.deleteMany({ where: { id: parsedId.data, userId } });
    return count > 0 ? { success: true, data: { id: parsedId.data } } : NOT_FOUND;
  } catch (error) {
    console.error("Deleting the item failed", error);
    return { success: false, error: "Could not delete the item. Please try again." };
  }
}
