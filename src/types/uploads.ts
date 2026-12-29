export interface UploadTarget {
  // Where the file is stored. Sent back to create the item.
  key: string;
  uploadUrl: string;
}

export type UploadResponse =
  | { success: true; data: UploadTarget }
  | { success: false; error: string };
