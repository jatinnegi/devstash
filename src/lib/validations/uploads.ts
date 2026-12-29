import * as z from "zod";

import { FILE_ITEM_TYPE_NAMES, getFileError } from "@/lib/file-types";

// Shown again in the app and sent as the name of the download.
export const fileNameSchema = z
  .string()
  .trim()
  .min(1, { error: "The file needs a name" })
  .max(255, { error: "The file name is too long" })
  // No folders or control characters.
  .regex(/^[^/\\\p{Cc}]+$/u, { error: "The file name has characters that aren't allowed" });

// What the browser says about a file before uploading it.
export const uploadSchema = z
  .object({
    type: z.enum(FILE_ITEM_TYPE_NAMES),
    fileName: fileNameSchema,
    contentType: z.string(),
    size: z.int(),
  })
  .superRefine(({ type, ...file }, context) => {
    const error = getFileError(type, file);
    if (error) {
      context.addIssue({ code: "custom", message: error });
    }
  });

export type UploadInput = z.input<typeof uploadSchema>;
