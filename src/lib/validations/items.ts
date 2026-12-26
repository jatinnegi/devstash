import * as z from "zod";

// Item IDs are cuids: letters and digits only.
export const itemIdSchema = z.string().regex(/^[a-z0-9]{1,64}$/i);

// Short text where an empty value means "not set".
const optionalText = z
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
});

export type UpdateItemInput = z.input<typeof updateItemSchema>;
export type UpdateItemData = z.output<typeof updateItemSchema>;
