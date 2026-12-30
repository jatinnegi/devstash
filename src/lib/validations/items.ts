import * as z from "zod";

import { SYSTEM_ITEM_TYPES } from "@/lib/item-types";
import { fileNameSchema } from "@/lib/validations/uploads";

// IDs are cuids: letters and digits only.
export const ID_PATTERN = /^[a-z0-9]{1,64}$/i;

export const itemIdSchema = z.string().regex(ID_PATTERN);

// Whether an item or collection is a favorite.
export const isFavoriteSchema = z.boolean();

export const isPinnedSchema = z.boolean();

// Short text where an empty value means "not set".
export const optionalText = z
  .string()
  .trim()
  .transform((value) => value || null)
  .nullable()
  .optional();

// Fields left out of the payload stay unchanged. Whether content or a URL is required
// depends on the item's type, which `updateItem` in `src/actions/items.ts` checks.
export const updateItemSchema = z.object({
  title: z.string().trim().min(1, { error: "Title is required" }),
  description: optionalText,
  // Not trimmed: leading spaces matter in code.
  content: z
    .string()
    .transform((value) => (value.trim() ? value : null))
    .nullable()
    .optional(),
  // Only web links, because the drawer renders the URL as a link (no `javascript:` URLs).
  url: z
    .string()
    .trim()
    .pipe(
      z.url({
        protocol: /^https?$/,
        error: "Enter a valid URL, starting with http:// or https://",
      }),
    )
    .nullable()
    .optional(),
  language: optionalText,
  tags: z
    .array(z.string().trim().min(1, { error: "Tags can't be empty" }))
    .transform((tags) => [...new Set(tags)]),
  // All collections the item should be in. The actions check that they belong to the user.
  collectionIds: z
    .array(z.string().regex(ID_PATTERN, { error: "Choose from your collections" }))
    .transform((ids) => [...new Set(ids)])
    .optional(),
});

// The same rules as for editing. Fields left out are saved as empty.
export const createItemSchema = updateItemSchema.extend({
  type: z.enum(
    SYSTEM_ITEM_TYPES.map((type) => type.name),
    { error: "Choose a type" },
  ),
  // The uploaded file of a file or image item. `createItem` checks the stored file itself.
  file: z.object({ key: z.string().min(1).max(255), name: fileNameSchema }).optional(),
});

export type CreateItemInput = z.input<typeof createItemSchema>;
export type UpdateItemInput = z.input<typeof updateItemSchema>;
export type UpdateItemData = z.output<typeof updateItemSchema>;
