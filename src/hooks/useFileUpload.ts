"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { uploadFile, UploadError } from "@/components/items/upload-file";
import { getFileError, getUploadContentType, type FileItemTypeName } from "@/lib/file-types";

interface SelectedFile {
  file: File;
  // Shows the local file, so nothing has to be downloaded again.
  previewUrl: string;
}

export type FileUploadState =
  | { status: "empty"; error?: string }
  | ({ status: "uploading"; progress: number } & SelectedFile)
  | ({ status: "done"; key: string } & SelectedFile);

export interface FileUploadControls {
  state: FileUploadState;
  select: (typeName: FileItemTypeName, file: File) => void;
  remove: () => void;
}

// Uploads a file as soon as it is chosen. Choosing another one or removing it cancels the upload.
export function useFileUpload(): FileUploadControls {
  const [state, setState] = useState<FileUploadState>({ status: "empty" });
  // Stops the current upload and frees its preview.
  const discardRef = useRef<(() => void) | null>(null);

  const remove = useCallback((error?: string) => {
    discardRef.current?.();
    discardRef.current = null;
    setState({ status: "empty", error });
  }, []);

  // When the form closes, or Next.js hides its page.
  useEffect(() => () => remove(), [remove]);

  async function select(typeName: FileItemTypeName, file: File) {
    const error = getFileError(typeName, {
      fileName: file.name,
      contentType: getUploadContentType(typeName, file.name, file.type),
      size: file.size,
    });
    remove(error ?? undefined);
    if (error) {
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;
    const selected = { file, previewUrl: URL.createObjectURL(file) };
    discardRef.current = () => {
      controller.abort();
      URL.revokeObjectURL(selected.previewUrl);
    };
    setState({ status: "uploading", progress: 0, ...selected });

    try {
      const key = await uploadFile(typeName, file, {
        signal,
        onProgress: (progress) => {
          if (!signal.aborted) {
            setState({ status: "uploading", progress, ...selected });
          }
        },
      });
      if (!signal.aborted) {
        setState({ status: "done", key, ...selected });
      }
    } catch (cause) {
      if (!signal.aborted) {
        remove(
          cause instanceof UploadError
            ? cause.message
            : "The upload failed. Check your connection and try again.",
        );
      }
    }
  }

  return { state, select, remove: () => remove() };
}
