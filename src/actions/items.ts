"use server";

import { refresh } from "next/cache";
import * as z from "zod";

import { auth } from "@/auth";
import { ownsCollections } from "@/lib/db/collections";
import {
  createItem as createItemInDb,
  deleteItem as deleteItemInDb,
  getItemKind,
  isFileSaved,
  setItemFavorite as setItemFavoriteInDb,
  setItemPinned,
  updateItem as updateItemInDb,
  type ItemFileData,
} from "@/lib/db/items";
import { canAddItem } from "@/lib/db/usage-limits";
import { isUserFileKey } from "@/lib/file-keys";
import { getFileError, isFileItemTypeName } from "@/lib/file-types";
import { getItemTypeFields, SYSTEM_ITEM_TYPES } from "@/lib/item-types";
import { canUsePro, FREE_LIMITS } from "@/lib/plan";
import { deleteStoredFile, getStoredFileInfo } from "@/lib/r2";
import {
  createItemSchema,
  isFavoriteSchema,
  isPinnedSchema,
  itemIdSchema,
  updateItemSchema,
  type CreateItemInput,
  type UpdateItemData,
  type UpdateItemInput,
} from "@/lib/validations/items";
import type { SetFavoriteResult } from "@/types/favorites";
import type { ItemDetail, ItemKind } from "@/types/items";

export type UpdateItemFieldErrors = Partial<Record<keyof UpdateItemInput, string[]>>;

export type CreateItemFieldErrors = Partial<Record<keyof CreateItemInput, string[]>>;

export type CreateItemResult =
  | { success: true; data: ItemDetail }
  | {
      success: false;
      error: string;
      fieldErrors?: CreateItemFieldErrors;
      upgradeRequired?: true;
    };

export type UpdateItemResult =
  | { success: true; data: ItemDetail }
  | { success: false; error: string; fieldErrors?: UpdateItemFieldErrors };

export type DeleteItemResult =
  | { success: true; data: { id: string } }
  | { success: false; error: string };

export type ToggleItemPinResult =
  | { success: true; data: { isPinned: boolean } }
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

async function getCollectionErrors(
  userId: string,
  { collectionIds = [] }: UpdateItemData,
): Promise<UpdateItemFieldErrors | null> {
  return (await ownsCollections(userId, collectionIds))
    ? null
    : { collectionIds: ["A collection no longer exists. Remove it and try again."] };
}

// Drops fields the item's type doesn't have, so they stay unchanged.
function pickTypeFields(kind: ItemKind, data: UpdateItemData): UpdateItemData {
  const fields = getItemTypeFields(kind);
  return {
    title: data.title,
    description: data.description,
    tags: data.tags,
    collectionIds: data.collectionIds,
    content: fields.content ? data.content : undefined,
    language: fields.language ? data.language : undefined,
    url: fields.url ? data.url : undefined,
  };
}

// Checks the uploaded file itself, because the browser could have sent anything.
async function getFileData(
  userId: string,
  typeName: string,
  file: CreateItemInput["file"],
): Promise<{ data: ItemFileData } | { error: string }> {
  if (!file || !isFileItemTypeName(typeName)) {
    return { error: "Choose a file" };
  }
  const uploadAgain = { error: "The upload wasn't found. Remove the file and choose it again." };
  if (!isUserFileKey(userId, file.key)) {
    return uploadAgain;
  }

  const [stored, isSaved] = await Promise.all([
    getStoredFileInfo(file.key),
    isFileSaved(userId, file.key),
  ]);
  if (!stored) {
    return uploadAgain;
  }
  // Two items must not share a file, because deleting one would break the other.
  if (isSaved) {
    return { error: "This file is already saved as an item." };
  }
  const error = getFileError(typeName, { fileName: file.name, ...stored });
  return error
    ? { error }
    : { data: { fileUrl: file.key, fileName: file.name, fileSize: stored.size } };
}

// Null if the user's plan allows the new item.
async function getPlanError(
  user: { id: string; isPro: boolean },
  isProType: boolean,
): Promise<string | null> {
  if (isProType && !canUsePro(user)) {
    return "Files and images need the Pro plan.";
  }
  return (await canAddItem(user.id, user))
    ? null
    : `The Free plan includes ${FREE_LIMITS.items} items. Upgrade to Pro to add more.`;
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
  const { type, file, content = null, url = null, ...rest } = parsed.data;
  const data = { ...rest, content, url };

  try {
    // The schema only accepts the names in this list.
    const { contentType, pro } = SYSTEM_ITEM_TYPES.find(({ name }) => name === type)!;
    const planError = await getPlanError(session.user, pro);
    if (planError) {
      return { success: false, error: planError, upgradeRequired: true };
    }

    const kind = { contentType, typeName: type };
    const errors = getMissingFieldErrors(kind, data) ?? (await getCollectionErrors(userId, data));
    if (errors) {
      return invalidFields(errors);
    }

    const fields = pickTypeFields(kind, data);
    if (!getItemTypeFields(kind).file) {
      return { success: true, data: await createItemInDb(userId, kind, fields) };
    }

    const fileData = await getFileData(userId, type, file);
    if ("error" in fileData) {
      return invalidFields({ file: [fileData.error] });
    }
    const item = await createItemInDb(userId, kind, { ...fields, ...fileData.data });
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
    const errors =
      getMissingFieldErrors(kind, parsed.data) ?? (await getCollectionErrors(userId, parsed.data));
    if (errors) {
      return invalidFields(errors);
    }

    const item = await updateItemInDb(userId, parsedId.data, pickTypeFields(kind, parsed.data));
    return item ? { success: true, data: item } : NOT_FOUND;
  } catch (error) {
    console.error("Updating the item failed", error);
    return { success: false, error: "Could not save your changes. Please try again." };
  }
}

// The item is already gone, so a failure only leaves an unused file behind.
async function removeFile(key: string) {
  try {
    await deleteStoredFile(key);
  } catch (error) {
    console.error(`Deleting the file ${key} failed`, error);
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
    const deleted = await deleteItemInDb(userId, parsedId.data);
    if (!deleted) {
      return NOT_FOUND;
    }
    if (deleted.fileKey) {
      await removeFile(deleted.fileKey);
    }
    return { success: true, data: { id: parsedId.data } };
  } catch (error) {
    console.error("Deleting the item failed", error);
    return { success: false, error: "Could not delete the item. Please try again." };
  }
}

export async function setItemFavorite(
  itemId: string,
  isFavorite: boolean,
): Promise<SetFavoriteResult> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return { success: false, error: "You're signed out. Sign in again to change your favorites." };
  }

  const parsedId = itemIdSchema.safeParse(itemId);
  if (!parsedId.success) {
    return NOT_FOUND;
  }
  const parsed = isFavoriteSchema.safeParse(isFavorite);
  if (!parsed.success) {
    return { success: false, error: "Could not change your favorites. Please try again." };
  }

  try {
    if (!(await setItemFavoriteInDb(userId, parsedId.data, parsed.data))) {
      return NOT_FOUND;
    }
  } catch (error) {
    console.error("Changing the item's favorite failed", error);
    return { success: false, error: "Could not change your favorites. Please try again." };
  }

  // Not `router.refresh()` in the browser, which is lost if the drawer closes while it loads.
  refresh();
  return { success: true, data: { isFavorite: parsed.data } };
}

// Takes the wanted state instead of flipping the saved one, so it always matches the button.
export async function toggleItemPin(
  itemId: string,
  isPinned: boolean,
): Promise<ToggleItemPinResult> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return { success: false, error: "You're signed out. Sign in again to change your pinned items." };
  }

  const parsedId = itemIdSchema.safeParse(itemId);
  if (!parsedId.success) {
    return NOT_FOUND;
  }
  const parsed = isPinnedSchema.safeParse(isPinned);
  if (!parsed.success) {
    return { success: false, error: "Could not change your pinned items. Please try again." };
  }

  try {
    if (!(await setItemPinned(userId, parsedId.data, parsed.data))) {
      return NOT_FOUND;
    }
  } catch (error) {
    console.error("Changing the item's pin failed", error);
    return { success: false, error: "Could not change your pinned items. Please try again." };
  }

  // Not `router.refresh()`, for the same reason as in `setItemFavorite`.
  refresh();
  return { success: true, data: { isPinned: parsed.data } };
}
