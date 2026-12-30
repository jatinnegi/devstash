import * as z from "zod";

import { optionalText } from "@/lib/validations/items";

export const createCollectionSchema = z.object({
  name: z.string().trim().min(1, { error: "Name is required" }),
  description: optionalText,
});

export type CreateCollectionInput = z.input<typeof createCollectionSchema>;
export type CreateCollectionData = z.output<typeof createCollectionSchema>;
