import { getUploadContentType, type FileItemTypeName } from "@/lib/file-types";
import type { UploadInput } from "@/lib/validations/uploads";
import type { UploadResponse, UploadTarget } from "@/types/uploads";

// An error with a message for the user.
export class UploadError extends Error {}

interface UploadOptions {
  signal: AbortSignal;
  // From 0 to 100.
  onProgress: (percent: number) => void;
}

async function requestUpload(input: UploadInput, signal: AbortSignal): Promise<UploadTarget> {
  const response = await fetch("/api/upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
    signal,
  });
  const result: UploadResponse = await response.json();
  if (!result.success) {
    throw new UploadError(result.error);
  }
  return result.data;
}

// `fetch` can't report upload progress.
function sendFile(
  uploadUrl: string,
  file: File,
  contentType: string,
  { signal, onProgress }: UploadOptions,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.upload.onprogress = ({ loaded, total }) => {
      onProgress(Math.round((loaded / total) * 100));
    };
    request.onload = () => {
      if (request.status >= 200 && request.status < 300) {
        resolve();
      } else {
        reject(new Error(`The upload failed with status ${request.status}`));
      }
    };
    request.onerror = () => reject(new Error("The upload failed"));
    request.onabort = () => reject(new Error("The upload was canceled"));
    signal.addEventListener("abort", () => request.abort(), { once: true });

    request.open("PUT", uploadUrl);
    request.setRequestHeader("Content-Type", contentType);
    request.send(file);
  });
}

// Uploads the file directly to R2 and returns its key.
export async function uploadFile(
  typeName: FileItemTypeName,
  file: File,
  options: UploadOptions,
): Promise<string> {
  const contentType = getUploadContentType(typeName, file.name, file.type);
  const { key, uploadUrl } = await requestUpload(
    { type: typeName, fileName: file.name, contentType, size: file.size },
    options.signal,
  );
  options.signal.throwIfAborted();
  await sendFile(uploadUrl, file, contentType, options);
  return key;
}
