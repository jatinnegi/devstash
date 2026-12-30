import * as z from "zod";

import { ID_PATTERN, optionalText } from "@/lib/validations/items";

export const collectionIdSchema = z.string().regex(ID_PATTERN);

export const createCollectionSchema = z.object({
  name: z.string().trim().min(1, { error: "Name is required" }),
  description: optionalText,
});

// Editing replaces both fields.
export const updateCollectionSchema = createCollectionSchema;

export type CreateCollectionInput = z.input<typeof createCollectionSchema>;
export type CreateCollectionData = z.output<typeof createCollectionSchema>;

export type UpdateCollectionInput = z.input<typeof updateCollectionSchema>;
export type UpdateCollectionData = z.output<typeof updateCollectionSchema>;
